import re
from datetime import datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.doctor_matching_agent import doctor_matching_agent
from app.agents.triage_agent import triage_agent
from app.models import Doctor, DoctorAvailability, Patient
from app.services import appointment_service, notification_service
from app.services.email_service import email_service
from app.services.openai_service import openai_service


SESSION_STORE: dict[str, dict[str, Any]] = {}


MANAGER_PROMPT = """
You are the MedFlow Manager Agent. You coordinate a medical intake conversation for a patient.

Your job:
1. Understand the patient's latest message in the context of the current session.
2. Decide the next action: triage symptoms, show doctors, show availability, book a selected slot,
   ask a focused follow-up question, or answer briefly.
3. Never invent doctors, slots, appointment IDs, or booking confirmations. Those must come from tools/database.
4. If symptoms sound dangerous, tell the patient to seek urgent/emergency care immediately and still offer booking
   only as a non-emergency follow-up.
5. Scheduling must be two-step: first show available doctors as unique numbered doctors; after the patient selects
   a doctor number, show that doctor's numbered slots; only then book a chosen slot.
6. Keep the patient-facing message warm, concise, and clinically cautious.

Return strict JSON with:
- intent: one of symptom_intake, show_doctors, show_availability, book_slot, select_slot, general_question, unknown
- symptoms: concise symptom summary, or null
- preferred_specialization: likely specialist, lowercase, or null
- selected_doctor_number: integer if user chose a numbered doctor, else null
- selected_slot_number: integer if user chose a numbered slot, else null
- selected_slot_id: integer if user gave an exact slot id, else null
- patient_message: one short patient-facing sentence for the next step
"""


MANAGER_SCHEMA = {
    "type": "object",
    "properties": {
        "intent": {
            "type": "string",
            "enum": [
                "symptom_intake",
                "show_doctors",
                "show_availability",
                "book_slot",
                "select_slot",
                "general_question",
                "unknown",
            ],
        },
        "symptoms": {"type": ["string", "null"]},
        "preferred_specialization": {"type": ["string", "null"]},
        "selected_doctor_number": {"type": ["integer", "null"]},
        "selected_slot_number": {"type": ["integer", "null"]},
        "selected_slot_id": {"type": ["integer", "null"]},
        "patient_message": {"type": "string"},
    },
    "required": [
        "intent",
        "symptoms",
        "preferred_specialization",
        "selected_doctor_number",
        "selected_slot_number",
        "selected_slot_id",
        "patient_message",
    ],
    "additionalProperties": False,
}


TRIAGE_PROMPT = """
You are the MedFlow Triage Agent. Classify patient symptoms for appointment guidance.

Rules:
- Be cautious but do not diagnose.
- Flag emergency red symptoms such as severe chest pain, breathing difficulty, stroke signs, seizures,
  fainting/unconsciousness, severe sudden headache, one-sided weakness, severe bleeding, or suicidal intent.
- Recommend the most suitable specialist.
- Ask at most two focused follow-up questions only if needed.

Return JSON with risk_level, urgency, recommended_specialist, urgent_care_alert, rationale, follow_up_questions,
and patient_message.
"""


TRIAGE_SCHEMA = {
    "type": "object",
    "properties": {
        "risk_level": {"type": "string", "enum": ["low", "moderate", "high"]},
        "urgency": {"type": "string", "enum": ["routine", "soon", "urgent", "emergency"]},
        "recommended_specialist": {"type": "string"},
        "urgent_care_alert": {"type": "boolean"},
        "rationale": {"type": "string"},
        "follow_up_questions": {"type": "array", "items": {"type": "string"}},
        "patient_message": {"type": "string"},
    },
    "required": [
        "risk_level",
        "urgency",
        "recommended_specialist",
        "urgent_care_alert",
        "rationale",
        "follow_up_questions",
        "patient_message",
    ],
    "additionalProperties": False,
}


class ConsultationAgentService:
    async def process(
        self,
        db: Session,
        *,
        patient: Patient,
        session_id: str,
        message: str,
        appointment_id: int | None = None,
    ) -> dict:
        session = SESSION_STORE.setdefault(
            session_id,
            {
                "symptoms": "",
                "specialization": None,
                "offered_doctors": [],
                "selected_doctor_id": None,
                "offered_slots": [],
                "last_agent": "manager_agent",
                "appointment_id": appointment_id,
            },
        )
        if appointment_id:
            session["appointment_id"] = appointment_id

        manager = await self._manager_decision(message=message, session=session)
        self._merge_session(session, manager, message)

        requested_specialization = self._extract_specialization_request(message)
        if requested_specialization:
            session["specialization"] = requested_specialization
            session["selected_doctor_id"] = None
            session["offered_slots"] = []
            return await self._show_doctors(db, session=session)

        intent = manager["intent"]
        if intent in {"symptom_intake", "general_question", "unknown"} and self._looks_like_symptom(message):
            return await self._triage_and_offer(db, patient=patient, session=session, message=message)

        if intent in {"show_doctors", "show_availability"} or self._asks_for_availability(message):
            if session.get("selected_doctor_id") and self._asks_for_slots(message):
                return await self._show_slots_for_selected_doctor(db, session=session)
            return await self._show_doctors(db, session=session)

        if intent in {"book_slot", "select_slot"} or self._asks_to_book(message):
            return await self._book_from_session(db, patient=patient, session=session, message=message, manager=manager)

        if session.get("offered_doctors") and not session.get("offered_slots") and self._extract_number(message):
            return await self._select_doctor_and_show_slots(db, session=session, message=message, manager=manager)

        if session.get("offered_slots") and self._extract_slot_number(message):
            return await self._book_from_session(db, patient=patient, session=session, message=message, manager=manager)

        if session.get("specialization"):
            return await self._show_doctors(db, session=session)

        return {
            "intent": "unknown",
            "route": "manager",
            "active_agent": "Manager Agent",
            "response": manager["patient_message"],
            "result": {
                "agent": "manager_agent",
                "status": "needs_clarification",
                "data": {"message": manager["patient_message"]},
                "missing_fields": ["symptoms"],
                "confidence": 0.55,
            },
            "missing_fields": ["symptoms"],
        }

    async def _manager_decision(self, *, message: str, session: dict) -> dict:
        payload = {
            "latest_patient_message": message,
            "session": {
                "symptoms": session.get("symptoms"),
                "specialization": session.get("specialization"),
                "offered_doctors": session.get("offered_doctors", [])[:5],
                "selected_doctor_id": session.get("selected_doctor_id"),
                "offered_slots": session.get("offered_slots", [])[:5],
                "appointment_id": session.get("appointment_id"),
            },
        }
        result = await openai_service.structured_completion(
            prompt=MANAGER_PROMPT,
            schema=MANAGER_SCHEMA,
            payload=payload,
        )
        if self._valid_manager_result(result):
            return result
        return self._fallback_manager(message=message, session=session)

    async def _triage_and_offer(self, db: Session, *, patient: Patient, session: dict, message: str) -> dict:
        triage = await self._triage(message=message, session=session)
        specialization = self._normalize_specialization(triage.get("recommended_specialist"))
        session["specialization"] = specialization
        doctors = self._find_available_doctors(db, specialization=specialization)
        session["offered_doctors"] = [self._doctor_dict(doctor) for doctor in doctors]
        session["selected_doctor_id"] = None
        session["offered_slots"] = []

        response_parts = [triage["patient_message"]]
        if triage.get("urgent_care_alert"):
            response_parts.append("Because this may be urgent, please seek emergency care now if symptoms are severe or worsening.")
        response_parts.append(f"I recommend a {specialization.title()} consultation.")
        if doctors and not self._has_exact_specialist(doctors, specialization):
            response_parts.append(
                f"I could not find an available {specialization.title()} doctor in the system, so I am showing the nearest available doctors."
            )
        response_parts.append(self._format_doctors(doctors))

        return {
            "intent": "triage",
            "route": "triage_agent -> doctor_matching_agent",
            "active_agent": "Doctor Matching Agent",
            "response": "\n\n".join(part for part in response_parts if part),
            "result": {
                "agent": "doctor_matching_agent",
                "status": "ready" if doctors else "needs_action",
                "data": {
                    "triage": triage,
                    "recommended_specialization": specialization,
                    "doctors": [self._doctor_dict(doctor) for doctor in doctors],
                    "message": "Reply with a doctor number to see that doctor's available slots.",
                },
                "missing_fields": [] if doctors else ["available_doctor"],
                "confidence": 0.86,
            },
            "missing_fields": [] if doctors else ["available_doctor"],
        }

    async def _triage(self, *, message: str, session: dict) -> dict:
        symptoms = self._combined_symptoms(session, message)
        payload = {"symptoms": symptoms, "patient_context": {"previous_symptoms": session.get("symptoms")}}
        result = await openai_service.structured_completion(prompt=TRIAGE_PROMPT, schema=TRIAGE_SCHEMA, payload=payload)
        if self._valid_triage_result(result):
            return result

        fallback = triage_agent.assess(symptoms=symptoms)
        fallback["rationale"] = "Rule-based fallback used because the LLM triage response was unavailable."
        fallback["follow_up_questions"] = []
        fallback["patient_message"] = fallback["message"]
        return fallback

    async def _show_doctors(self, db: Session, *, session: dict) -> dict:
        specialization = self._normalize_specialization(session.get("specialization")) or "general medicine"
        doctors, exact_match = self._find_doctors_for_listing(db, specialization=specialization)
        session["offered_doctors"] = [self._doctor_dict(doctor) for doctor in doctors]
        session["selected_doctor_id"] = None
        session["offered_slots"] = []

        message = self._format_doctors(doctors)
        if doctors and not exact_match:
            message = (
                f"I could not find a {specialization.title()} doctor in the database, "
                f"so I am showing all doctors instead.\n\n{message}"
            )
        return {
            "intent": "show_doctors",
            "route": "doctor_matching_agent",
            "active_agent": "Doctor Matching Agent",
            "response": message,
            "result": {
                "agent": "doctor_matching_agent",
                "status": "ready" if doctors else "needs_action",
                "data": {
                    "recommended_specialization": specialization,
                    "doctors": [self._doctor_dict(doctor) for doctor in doctors],
                    "message": message,
                },
                "missing_fields": [] if doctors else ["available_doctor"],
                "confidence": 0.84,
            },
            "missing_fields": [] if doctors else ["available_doctor"],
        }

    async def _select_doctor_and_show_slots(self, db: Session, *, session: dict, message: str, manager: dict) -> dict:
        doctor_id = self._doctor_id_from_number(
            session.get("offered_doctors", []),
            manager.get("selected_doctor_number") or self._extract_number(message),
        )
        if doctor_id is None:
            return {
                "intent": "select_doctor",
                "route": "doctor_matching_agent",
                "active_agent": "Doctor Matching Agent",
                "response": "Please choose a doctor number from the list, for example: doctor 1.",
                "result": {
                    "agent": "doctor_matching_agent",
                    "status": "needs_selection",
                    "data": {"doctors": session.get("offered_doctors", [])},
                    "missing_fields": ["doctor_number"],
                    "confidence": 0.8,
                },
                "missing_fields": ["doctor_number"],
            }
        session["selected_doctor_id"] = doctor_id
        return await self._show_slots_for_selected_doctor(db, session=session)

    async def _show_slots_for_selected_doctor(self, db: Session, *, session: dict) -> dict:
        doctor = db.get(Doctor, session.get("selected_doctor_id"))
        if not doctor:
            session["selected_doctor_id"] = None
            return await self._show_doctors(db, session=session)

        slots = self._find_slots(db, doctors=[doctor])
        session["offered_slots"] = slots
        message = self._format_slots(slots, doctor)
        return {
            "intent": "show_availability",
            "route": "scheduling_agent",
            "active_agent": "Scheduling Agent",
            "response": message,
            "result": {
                "agent": "scheduling_agent",
                "status": "ready" if slots else "needs_action",
                "data": {
                    "doctor": self._doctor_dict(doctor),
                    "available_slots": slots,
                    "message": message,
                },
                "missing_fields": [] if slots else ["available_slot"],
                "confidence": 0.85,
            },
            "missing_fields": [] if slots else ["available_slot"],
        }

    async def _book_from_session(
        self,
        db: Session,
        *,
        patient: Patient,
        session: dict,
        message: str,
        manager: dict,
    ) -> dict:
        offered_slots = session.get("offered_slots", [])
        if not offered_slots:
            if session.get("offered_doctors"):
                if len(session.get("offered_doctors", [])) == 1 and not self._extract_number(message):
                    session["selected_doctor_id"] = session["offered_doctors"][0]["id"]
                    return await self._show_slots_for_selected_doctor(db, session=session)
                return await self._select_doctor_and_show_slots(db, session=session, message=message, manager=manager)
            return await self._show_doctors(db, session=session)

        slot_id = manager.get("selected_slot_id") or self._slot_id_from_number(
            offered_slots,
            manager.get("selected_slot_number") or self._extract_slot_number(message),
        )
        if slot_id is None and len(offered_slots) == 1:
            slot_id = offered_slots[0]["slot_id"]

        if slot_id is None:
            return {
                "intent": "select_slot",
                "route": "scheduling_agent",
                "active_agent": "Scheduling Agent",
                "response": "Please choose a slot number from the list, for example: book slot 1.",
                "result": {
                    "agent": "scheduling_agent",
                    "status": "needs_selection",
                    "data": {"available_slots": offered_slots},
                    "missing_fields": ["slot_number"],
                    "confidence": 0.8,
                },
                "missing_fields": ["slot_number"],
            }

        slot = db.get(DoctorAvailability, slot_id)
        if not slot or slot.is_booked:
            session["offered_slots"] = []
            return {
                "intent": "book_slot",
                "route": "scheduling_agent",
                "active_agent": "Scheduling Agent",
                "response": "That slot is no longer available. I can show the latest available slots again.",
                "result": {
                    "agent": "scheduling_agent",
                    "status": "slot_unavailable",
                    "data": {"slot_id": slot_id},
                    "missing_fields": ["available_slot"],
                    "confidence": 0.82,
                },
                "missing_fields": ["available_slot"],
            }

        appointment = appointment_service.book_slot(
            db,
            patient=patient,
            slot_id=slot.id,
            reason=session.get("symptoms") or message,
        )
        doctor = db.get(Doctor, appointment.doctor_id) if appointment.doctor_id else None
        session["appointment_id"] = appointment.id
        session["selected_doctor_id"] = None
        session["offered_doctors"] = []
        session["offered_slots"] = []
        await self._send_booking_email(patient=patient, doctor=doctor, appointment=appointment)

        when = self._format_datetime(appointment.scheduled_at)
        doctor_name = doctor.name if doctor else "your doctor"
        response = (
            f"Your appointment is booked with {doctor_name} for {when}. "
            "I have sent the confirmation email to your registered email address."
        )
        return {
            "intent": "book_slot",
            "route": "scheduling_agent",
            "active_agent": "Scheduling Agent",
            "response": response,
            "result": {
                "agent": "scheduling_agent",
                "status": "booked",
                "data": {
                    "appointment_id": appointment.id,
                    "doctor": self._doctor_dict(doctor) if doctor else None,
                    "scheduled_at": appointment.scheduled_at.isoformat() if appointment.scheduled_at else None,
                    "message": response,
                },
                "missing_fields": [],
                "confidence": 0.9,
            },
            "missing_fields": [],
        }

    async def _send_booking_email(self, *, patient: Patient, doctor: Doctor | None, appointment) -> None:
        doctor_name = doctor.name if doctor else "your doctor"
        when = self._format_datetime(appointment.scheduled_at)
        subject = "MedFlow appointment confirmed"
        body = (
            f"Hello {patient.name or 'there'},\n\n"
            f"Your MedFlow appointment is confirmed with {doctor_name} for {when}.\n"
            f"Appointment ID: {appointment.id}\n\n"
            "If symptoms become severe or urgent, please seek emergency care immediately.\n\n"
            "MedFlow AI"
        )
        try:
            await email_service.send_email(recipient_email=patient.email, subject=subject, body=body)
        except Exception as exc:
            # The booking is still valid; store a clean notification record for follow-up.
            notification_service.log_notification(
                Session.object_session(patient),
                recipient_email=patient.email,
                notification_type="appointment_email_failed",
                subject=subject,
                status="failed",
                error_message=str(exc),
            )

    def _merge_session(self, session: dict, manager: dict, message: str) -> None:
        symptoms = manager.get("symptoms")
        if symptoms:
            session["symptoms"] = symptoms
        elif self._looks_like_symptom(message):
            session["symptoms"] = self._combined_symptoms(session, message)

        specialization = manager.get("preferred_specialization")
        if specialization:
            session["specialization"] = self._normalize_specialization(specialization)

    def _fallback_manager(self, *, message: str, session: dict) -> dict:
        slot_number = self._extract_slot_number(message)
        if self._asks_to_book(message):
            intent = "book_slot"
        elif self._asks_for_availability(message):
            intent = "show_availability"
        elif self._extract_specialization_request(message):
            intent = "show_doctors"
        elif self._looks_like_symptom(message):
            intent = "symptom_intake"
        elif slot_number:
            intent = "select_slot"
        else:
            intent = "unknown"

        specialization = None
        explicit_specialization = self._extract_specialization_request(message)
        if explicit_specialization:
            specialization = explicit_specialization
        elif self._looks_like_symptom(message):
            match = doctor_matching_agent.match(symptoms=self._combined_symptoms(session, message))
            specialization = match["data"]["primary_specialization"]

        return {
            "intent": intent,
            "symptoms": self._combined_symptoms(session, message) if self._looks_like_symptom(message) else None,
            "preferred_specialization": specialization,
            "selected_slot_number": slot_number,
            "selected_doctor_number": slot_number,
            "selected_slot_id": self._extract_slot_id(message),
            "patient_message": "I can help with symptoms, recommend a doctor, show slots, and book an appointment.",
        }

    def _find_doctors(self, db: Session, *, specialization: str) -> list[Doctor]:
        doctors = list(
            db.scalars(
                select(Doctor)
                .where(Doctor.specialization.ilike(f"%{specialization}%"))
                .order_by(Doctor.experience_years.desc(), Doctor.name)
            ).all()
        )
        if doctors:
            return doctors
        return list(db.scalars(select(Doctor).order_by(Doctor.experience_years.desc(), Doctor.name)).all())

    def _find_doctors_for_listing(self, db: Session, *, specialization: str) -> tuple[list[Doctor], bool]:
        doctors = list(
            db.scalars(
                select(Doctor)
                .where(Doctor.specialization.ilike(f"%{specialization}%"))
                .order_by(Doctor.experience_years.desc(), Doctor.name)
            ).all()
        )
        if doctors:
            return doctors, True
        return list(db.scalars(select(Doctor).order_by(Doctor.experience_years.desc(), Doctor.name)).all()), False

    def _find_available_doctors(self, db: Session, *, specialization: str) -> list[Doctor]:
        doctors = [doctor for doctor in self._find_doctors(db, specialization=specialization) if self._has_open_slots(db, doctor)]
        if doctors:
            return doctors
        return [
            doctor
            for doctor in db.scalars(select(Doctor).order_by(Doctor.experience_years.desc(), Doctor.name)).all()
            if self._has_open_slots(db, doctor)
        ]

    def _has_open_slots(self, db: Session, doctor: Doctor) -> bool:
        return db.scalar(
            select(DoctorAvailability.id)
            .where(DoctorAvailability.doctor_id == doctor.id)
            .where(DoctorAvailability.is_booked.is_(False))
            .limit(1)
        ) is not None

    def _has_exact_specialist(self, doctors: list[Doctor], specialization: str) -> bool:
        normalized = specialization.lower()
        return any(normalized in doctor.specialization.lower() for doctor in doctors)

    def _find_slots(self, db: Session, *, doctors: list[Doctor]) -> list[dict]:
        slots = []
        for doctor in doctors:
            available = list(
                db.scalars(
                    select(DoctorAvailability)
                    .where(DoctorAvailability.doctor_id == doctor.id)
                    .where(DoctorAvailability.is_booked.is_(False))
                    .order_by(DoctorAvailability.start_time)
                    .limit(3)
                ).all()
            )
            for slot in available:
                slots.append(
                    {
                        "slot_id": slot.id,
                        "doctor_id": doctor.id,
                        "doctor_name": doctor.name,
                        "specialization": doctor.specialization,
                        "experience_years": doctor.experience_years,
                        "start_time": slot.start_time.isoformat(),
                        "end_time": slot.end_time.isoformat(),
                    }
                )
        return slots[:6]

    def _format_doctors(self, doctors: list[Doctor]) -> str:
        if not doctors:
            return "I could not find doctors in the system yet. Please ask the clinic admin to add doctor profiles and availability."
        lines = ["Here are the available doctors. Reply with the doctor number to see available slots:"]
        for index, doctor in enumerate(doctors, start=1):
            lines.append(
                f"{index}. {doctor.name} - {doctor.specialization} - {doctor.experience_years} years experience"
            )
        return "\n".join(lines)

    def _format_slots(self, slots: list[dict], doctor: Doctor) -> str:
        if not slots:
            return f"{doctor.name} does not have open slots right now. You can choose another doctor number."

        lines = [f"Available slots for {doctor.name}. Reply with the slot number you want to book:"]
        for index, slot in enumerate(slots, start=1):
            lines.append(
                f"{index}. {self._format_iso_datetime(slot['start_time'])}"
            )
        return "\n".join(lines)

    def _slot_id_from_number(self, offered_slots: list[dict], number: int | None) -> int | None:
        if not number or number < 1 or number > len(offered_slots):
            return None
        return offered_slots[number - 1]["slot_id"]

    def _doctor_id_from_number(self, offered_doctors: list[dict], number: int | None) -> int | None:
        if not number or number < 1 or number > len(offered_doctors):
            return None
        return offered_doctors[number - 1]["id"]

    def _extract_number(self, message: str) -> int | None:
        normalized = message.lower()
        word_map = {"first": 1, "second": 2, "third": 3, "fourth": 4, "fifth": 5, "sixth": 6}
        for word, number in word_map.items():
            if word in normalized:
                return number
        match = re.search(r"\b(\d+)\b", normalized)
        return int(match.group(1)) if match else None

    def _extract_slot_number(self, message: str) -> int | None:
        normalized = message.lower()
        word_map = {"first": 1, "second": 2, "third": 3, "fourth": 4, "fifth": 5, "sixth": 6}
        for word, number in word_map.items():
            if word in normalized:
                return number
        match = re.search(r"(?:slot\s*)?(\d+)", normalized)
        return int(match.group(1)) if match else None

    def _extract_slot_id(self, message: str) -> int | None:
        match = re.search(r"slot\s*id\s*(\d+)", message.lower())
        return int(match.group(1)) if match else None

    def _asks_to_book(self, message: str) -> bool:
        normalized = message.lower()
        return any(term in normalized for term in ["book", "confirm", "schedule it", "reserve", "yes"])

    def _asks_for_availability(self, message: str) -> bool:
        normalized = message.lower()
        return any(term in normalized for term in ["available", "availability", "slots", "show doctor", "show the doctor", "doctors"])

    def _asks_for_slots(self, message: str) -> bool:
        normalized = message.lower()
        return any(term in normalized for term in ["slot", "slots", "availability", "available time"])

    def _looks_like_symptom(self, message: str) -> bool:
        normalized = message.lower()
        symptom_terms = [
            "pain", "fever", "cough", "cold", "headache", "weakness", "dizzy", "nausea", "vomit",
            "rash", "breathing", "chest", "throat", "stomach", "fatigue", "swelling", "bleeding",
            "allergy", "allergies", "hives", "itching", "skin",
        ]
        return any(term in normalized for term in symptom_terms)

    def _extract_specialization_request(self, message: str) -> str | None:
        normalized = message.lower().strip()
        normalized = re.sub(r"[^a-z\s-]", " ", normalized)
        normalized = re.sub(r"\s+", " ", normalized).strip()
        specializations = {
            "cardiology", "cardiologist",
            "pulmonology", "pulmonologist",
            "neurology", "neurologist",
            "orthopedics", "orthopedic", "orthopedist",
            "dermatology", "dermatologist",
            "gastroenterology", "gastroenterologist",
            "ophthalmology", "ophthalmologist",
            "ent",
            "psychiatry", "psychiatrist",
            "endocrinology", "endocrinologist",
            "general medicine", "general physician",
        }
        for specialization in specializations:
            if re.search(rf"\b{re.escape(specialization)}\b", normalized):
                return self._normalize_specialization(specialization)

        problem_to_specialization = {
            "skin": "dermatology",
            "rash": "dermatology",
            "itching": "dermatology",
            "allergy": "dermatology",
            "allergies": "dermatology",
            "hives": "dermatology",
            "chest": "cardiology",
            "heart": "cardiology",
            "breathing": "pulmonology",
            "cough": "pulmonology",
            "headache": "neurology",
            "migraine": "neurology",
            "joint": "orthopedics",
            "bone": "orthopedics",
            "stomach": "gastroenterology",
            "nausea": "gastroenterology",
            "eye": "ophthalmology",
            "vision": "ophthalmology",
            "ear": "ent",
            "throat": "ent",
            "anxiety": "psychiatry",
            "diabetes": "endocrinology",
            "thyroid": "endocrinology",
        }
        for term, specialization in problem_to_specialization.items():
            if re.search(rf"\b{term}\b", normalized):
                return specialization
        return None

    def _combined_symptoms(self, session: dict, message: str) -> str:
        previous = str(session.get("symptoms") or "").strip()
        current = message.strip()
        if previous and current.lower() not in previous.lower():
            return f"{previous}; {current}"
        return current or previous

    def _normalize_specialization(self, specialization: str | None) -> str:
        if not specialization:
            return "general medicine"
        normalized = specialization.strip().lower()
        aliases = {
            "pulmonologist": "pulmonology",
            "neurologist": "neurology",
            "cardiologist": "cardiology",
            "dermatologist": "dermatology",
            "orthopedic": "orthopedics",
            "orthopedist": "orthopedics",
            "gastroenterologist": "gastroenterology",
            "ophthalmologist": "ophthalmology",
            "psychiatrist": "psychiatry",
            "endocrinologist": "endocrinology",
            "general physician": "general medicine",
            "internal medicine": "general medicine",
        }
        return aliases.get(normalized, normalized)

    def _valid_manager_result(self, result: dict) -> bool:
        return isinstance(result, dict) and result.get("intent") in MANAGER_SCHEMA["properties"]["intent"]["enum"]

    def _valid_triage_result(self, result: dict) -> bool:
        return isinstance(result, dict) and bool(result.get("recommended_specialist")) and bool(result.get("patient_message"))

    def _doctor_dict(self, doctor: Doctor | None) -> dict | None:
        if not doctor:
            return None
        return {
            "id": doctor.id,
            "name": doctor.name,
            "specialization": doctor.specialization,
            "experience_years": doctor.experience_years,
            "phone": doctor.phone,
        }

    def _format_iso_datetime(self, value: str) -> str:
        try:
            return self._format_datetime(datetime.fromisoformat(value))
        except ValueError:
            return value

    def _format_datetime(self, value: datetime | None) -> str:
        if not value:
            return "the selected time"
        return value.strftime("%b %d, %Y at %I:%M %p")


consultation_agent_service = ConsultationAgentService()
