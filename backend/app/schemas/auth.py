from pydantic import BaseModel, EmailStr, Field


class DoctorRegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    specialization: str = Field(min_length=2, max_length=120)
    experience_years: int = Field(ge=0, le=80)
    license_number: str = Field(min_length=3, max_length=80)
    phone: str = Field(min_length=7, max_length=30)


class DoctorLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class PatientOtpRequest(BaseModel):
    email: EmailStr


class PatientOtpVerifyRequest(BaseModel):
    email: EmailStr
    otp: str = Field(min_length=4, max_length=12)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str


class DoctorResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    specialization: str
    experience_years: int
    license_number: str
    phone: str

    model_config = {"from_attributes": True}


class PatientResponse(BaseModel):
    id: int
    patient_id: str
    email: EmailStr
    name: str | None = None
    phone: str | None = None

    model_config = {"from_attributes": True}


class DoctorAuthResponse(BaseModel):
    doctor: DoctorResponse
    token: TokenResponse


class PatientOtpResponse(BaseModel):
    email: EmailStr
    otp_sent: bool


class PatientAuthResponse(BaseModel):
    patient: PatientResponse
    token: TokenResponse

