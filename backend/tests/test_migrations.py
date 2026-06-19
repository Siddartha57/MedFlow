from pathlib import Path


def test_initial_migration_is_present() -> None:
    migration = (
        Path(__file__).resolve().parents[1]
        / "migrations"
        / "versions"
        / "20260618_0001_initial_schema.py"
    )

    assert migration.exists()
    content = migration.read_text(encoding="utf-8")
    for table_name in [
        "patients",
        "doctors",
        "appointments",
        "diagnostic_tests",
        "medical_reports",
        "prescriptions",
        "followups",
        "agent_logs",
    ]:
        assert f'"{table_name}"' in content
