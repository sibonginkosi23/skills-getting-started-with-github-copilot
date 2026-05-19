import os
import re
import sqlite3
import shutil
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import List, Optional

from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import bcrypt
from jose import JWTError, jwt
from pydantic import BaseModel

SECRET_KEY = os.environ.get("SECRET_KEY", "change-me-in-production-32-chars!!")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 8

BASE_DIR = Path(__file__).parent.parent
DB_PATH = BASE_DIR / "school_jobs.db"
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".doc", ".jpg", ".jpeg", ".png"}

app = FastAPI(title="School Job Application Portal")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db():
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    try:
        yield conn
    finally:
        conn.close()


def init_db():
    with sqlite3.connect(str(DB_PATH)) as conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY, name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'applicant'
            );
            CREATE TABLE IF NOT EXISTS job_posts (
                id TEXT PRIMARY KEY, title TEXT NOT NULL,
                description TEXT NOT NULL, required_documents TEXT NOT NULL,
                deadline TEXT, is_active INTEGER NOT NULL DEFAULT 1,
                created_by TEXT NOT NULL, created_at TEXT NOT NULL,
                FOREIGN KEY (created_by) REFERENCES users(id)
            );
            CREATE TABLE IF NOT EXISTS applications (
                id TEXT PRIMARY KEY, job_id TEXT NOT NULL,
                applicant_id TEXT NOT NULL, submitted_at TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                FOREIGN KEY (job_id) REFERENCES job_posts(id),
                FOREIGN KEY (applicant_id) REFERENCES users(id),
                UNIQUE (job_id, applicant_id)
            );
            CREATE TABLE IF NOT EXISTS documents (
                id TEXT PRIMARY KEY, application_id TEXT NOT NULL,
                original_filename TEXT NOT NULL, stored_filename TEXT NOT NULL,
                matched_requirement TEXT,
                FOREIGN KEY (application_id) REFERENCES applications(id)
            );
        """)


init_db()


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    role: str = "applicant"


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    name: str
    user_id: str


class UserOut(BaseModel):
    id: str
    name: str
    email: str
    role: str


class UserProfileOut(BaseModel):
    id: str
    name: str
    email: str
    role: str
    applications_count: int
    jobs_created_count: int


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None


class JobPostIn(BaseModel):
    title: str
    description: str
    required_documents: List[str]
    deadline: Optional[str] = None


class JobPostOut(BaseModel):
    id: str
    title: str
    description: str
    required_documents: List[str]
    deadline: Optional[str]
    is_active: bool
    created_by: str
    created_at: str


class DocumentOut(BaseModel):
    id: str
    original_filename: str
    stored_filename: str
    matched_requirement: Optional[str]


class ApplicationOut(BaseModel):
    id: str
    job_id: str
    applicant_id: str
    submitted_at: str
    status: str
    documents: List[DocumentOut] = []
    applicant_name: Optional[str] = None
    job_title: Optional[str] = None


class StatusUpdateRequest(BaseModel):
    status: str


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode(), hashed.encode())


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode["exp"] = expire
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(request: Request, db: sqlite3.Connection = Depends(get_db)):
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    token = auth_header.split(" ", 1)[1]
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    row = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=401, detail="User not found")
    return row


def require_admin(current_user=Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


KEYWORD_ALIASES = {
    "cv": ["cv", "curriculum", "resume"],
    "id": ["id", "identity", "identification", "national"],
    "cover letter": ["cover", "motivation", "motivational", "letter"],
    "matric": ["matric", "grade12", "certificate", "cert"],
    "transcript": ["transcript", "academic", "record", "results"],
    "reference": ["reference", "referee", "recommendation"],
    "qualifications": ["qualification", "degree", "diploma"],
}


def _normalize(text: str) -> str:
    return re.sub(r"[^a-z0-9 ]", " ", text.lower())


def match_document(filename: str, required_docs: List[str]) -> Optional[str]:
    fname = _normalize(Path(filename).stem)
    for req in required_docs:
        req_norm = _normalize(req)
        if req_norm in fname or fname in req_norm:
            return req
        for _key, aliases in KEYWORD_ALIASES.items():
            if any(a in req_norm for a in aliases):
                if any(a in fname for a in aliases):
                    return req
        req_words = {w for w in req_norm.split() if len(w) > 2}
        fname_words = {w for w in fname.split() if len(w) > 2}
        if req_words & fname_words:
            return req
    return None


@app.post("/auth/register", response_model=TokenResponse)
def register(body: RegisterRequest, db: sqlite3.Connection = Depends(get_db)):
    existing = db.execute("SELECT id FROM users WHERE email = ?", (body.email,)).fetchone()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    if body.role not in ("admin", "applicant"):
        raise HTTPException(status_code=400, detail="role must be admin or applicant")
    user_id = str(uuid.uuid4())
    db.execute(
        "INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)",
        (user_id, body.name, body.email, hash_password(body.password), body.role),
    )
    db.commit()
    token = create_access_token({"sub": user_id})
    return TokenResponse(access_token=token, role=body.role, name=body.name, user_id=user_id)


@app.post("/auth/login", response_model=TokenResponse)
def login(body: LoginRequest, db: sqlite3.Connection = Depends(get_db)):
    row = db.execute("SELECT * FROM users WHERE email = ?", (body.email,)).fetchone()
    if not row or not verify_password(body.password, row["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token({"sub": row["id"]})
    return TokenResponse(access_token=token, role=row["role"], name=row["name"], user_id=row["id"])


@app.get("/auth/me", response_model=UserOut)
def me(current_user=Depends(get_current_user)):
    return UserOut(id=current_user["id"], name=current_user["name"],
                   email=current_user["email"], role=current_user["role"])


def _get_profile_row(db: sqlite3.Connection, user_id: str):
    return db.execute(
        """
        SELECT
            u.id,
            u.name,
            u.email,
            u.role,
            (SELECT COUNT(*) FROM applications a WHERE a.applicant_id = u.id) AS applications_count,
            (SELECT COUNT(*) FROM job_posts j WHERE j.created_by = u.id) AS jobs_created_count
        FROM users u
        WHERE u.id = ?
        """,
        (user_id,),
    ).fetchone()


def _profile_row_to_out(row) -> UserProfileOut:
    return UserProfileOut(
        id=row["id"],
        name=row["name"],
        email=row["email"],
        role=row["role"],
        applications_count=int(row["applications_count"] or 0),
        jobs_created_count=int(row["jobs_created_count"] or 0),
    )


@app.get("/profiles", response_model=List[UserProfileOut])
def list_profiles(db: sqlite3.Connection = Depends(get_db), _=Depends(require_admin)):
    rows = db.execute(
        """
        SELECT
            u.id,
            u.name,
            u.email,
            u.role,
            (SELECT COUNT(*) FROM applications a WHERE a.applicant_id = u.id) AS applications_count,
            (SELECT COUNT(*) FROM job_posts j WHERE j.created_by = u.id) AS jobs_created_count
        FROM users u
        ORDER BY u.name COLLATE NOCASE ASC
        """
    ).fetchall()
    return [_profile_row_to_out(r) for r in rows]


@app.patch("/profiles/{user_id}", response_model=UserProfileOut)
def update_profile(
    user_id: str,
    body: ProfileUpdateRequest,
    db: sqlite3.Connection = Depends(get_db),
    admin=Depends(require_admin),
):
    existing = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not existing:
        raise HTTPException(status_code=404, detail="Profile not found")

    updates = []
    params = []

    if body.name is not None:
        clean_name = body.name.strip()
        if not clean_name:
            raise HTTPException(status_code=400, detail="Name cannot be empty")
        updates.append("name = ?")
        params.append(clean_name)

    if body.role is not None:
        if body.role not in ("admin", "applicant"):
            raise HTTPException(status_code=400, detail="role must be admin or applicant")
        if existing["id"] == admin["id"] and body.role != "admin":
            raise HTTPException(status_code=400, detail="You cannot remove your own admin role")
        if existing["role"] == "admin" and body.role == "applicant":
            admin_count = db.execute("SELECT COUNT(*) AS count FROM users WHERE role='admin'").fetchone()["count"]
            if admin_count <= 1:
                raise HTTPException(status_code=400, detail="At least one admin must remain")
        updates.append("role = ?")
        params.append(body.role)

    if not updates:
        raise HTTPException(status_code=400, detail="No profile changes provided")

    params.append(user_id)
    db.execute(f"UPDATE users SET {', '.join(updates)} WHERE id = ?", params)
    db.commit()

    row = _get_profile_row(db, user_id)
    return _profile_row_to_out(row)


def _job_row_to_out(row) -> JobPostOut:
    return JobPostOut(
        id=row["id"], title=row["title"], description=row["description"],
        required_documents=row["required_documents"].split("||"),
        deadline=row["deadline"], is_active=bool(row["is_active"]),
        created_by=row["created_by"], created_at=row["created_at"],
    )


@app.get("/jobs", response_model=List[JobPostOut])
def list_jobs(db: sqlite3.Connection = Depends(get_db)):
    rows = db.execute("SELECT * FROM job_posts WHERE is_active = 1 ORDER BY created_at DESC").fetchall()
    return [_job_row_to_out(r) for r in rows]


@app.get("/jobs/all", response_model=List[JobPostOut])
def list_all_jobs(db: sqlite3.Connection = Depends(get_db), _=Depends(require_admin)):
    rows = db.execute("SELECT * FROM job_posts ORDER BY created_at DESC").fetchall()
    return [_job_row_to_out(r) for r in rows]


@app.get("/jobs/{job_id}", response_model=JobPostOut)
def get_job(job_id: str, db: sqlite3.Connection = Depends(get_db)):
    row = db.execute("SELECT * FROM job_posts WHERE id = ?", (job_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Job not found")
    return _job_row_to_out(row)


@app.post("/jobs", response_model=JobPostOut)
def create_job(body: JobPostIn, db: sqlite3.Connection = Depends(get_db), admin=Depends(require_admin)):
    job_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    db.execute(
        "INSERT INTO job_posts (id, title, description, required_documents, deadline, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (job_id, body.title, body.description, "||".join(body.required_documents), body.deadline, admin["id"], now),
    )
    db.commit()
    row = db.execute("SELECT * FROM job_posts WHERE id = ?", (job_id,)).fetchone()
    return _job_row_to_out(row)


@app.put("/jobs/{job_id}", response_model=JobPostOut)
def update_job(job_id: str, body: JobPostIn, db: sqlite3.Connection = Depends(get_db), _=Depends(require_admin)):
    row = db.execute("SELECT id FROM job_posts WHERE id = ?", (job_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Job not found")
    db.execute(
        "UPDATE job_posts SET title=?, description=?, required_documents=?, deadline=? WHERE id=?",
        (body.title, body.description, "||".join(body.required_documents), body.deadline, job_id),
    )
    db.commit()
    row = db.execute("SELECT * FROM job_posts WHERE id = ?", (job_id,)).fetchone()
    return _job_row_to_out(row)


@app.patch("/jobs/{job_id}/toggle", response_model=JobPostOut)
def toggle_job(job_id: str, db: sqlite3.Connection = Depends(get_db), _=Depends(require_admin)):
    row = db.execute("SELECT * FROM job_posts WHERE id = ?", (job_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Job not found")
    new_active = 0 if row["is_active"] else 1
    db.execute("UPDATE job_posts SET is_active=? WHERE id=?", (new_active, job_id))
    db.commit()
    row = db.execute("SELECT * FROM job_posts WHERE id = ?", (job_id,)).fetchone()
    return _job_row_to_out(row)


def _build_app_out(app_row, db) -> ApplicationOut:
    doc_rows = db.execute("SELECT * FROM documents WHERE application_id = ?", (app_row["id"],)).fetchall()
    docs = [DocumentOut(id=r["id"], original_filename=r["original_filename"],
                        stored_filename=r["stored_filename"],
                        matched_requirement=r["matched_requirement"]) for r in doc_rows]
    applicant = db.execute("SELECT name FROM users WHERE id=?", (app_row["applicant_id"],)).fetchone()
    job = db.execute("SELECT title FROM job_posts WHERE id=?", (app_row["job_id"],)).fetchone()
    return ApplicationOut(
        id=app_row["id"], job_id=app_row["job_id"], applicant_id=app_row["applicant_id"],
        submitted_at=app_row["submitted_at"], status=app_row["status"], documents=docs,
        applicant_name=applicant["name"] if applicant else None,
        job_title=job["title"] if job else None,
    )


@app.post("/jobs/{job_id}/apply", response_model=ApplicationOut)
async def apply_for_job(
    job_id: str,
    files: List[UploadFile] = File(...),
    db: sqlite3.Connection = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if current_user["role"] != "applicant":
        raise HTTPException(status_code=403, detail="Only applicants can apply")
    job_row = db.execute("SELECT * FROM job_posts WHERE id = ?", (job_id,)).fetchone()
    if not job_row:
        raise HTTPException(status_code=404, detail="Job not found")
    if not job_row["is_active"]:
        raise HTTPException(status_code=400, detail="Job posting is no longer active")
    existing = db.execute("SELECT id FROM applications WHERE job_id=? AND applicant_id=?",
                          (job_id, current_user["id"])).fetchone()
    if existing:
        raise HTTPException(status_code=400, detail="You have already applied for this job")
    required_docs = job_row["required_documents"].split("||")
    for f in files:
        ext = Path(f.filename).suffix.lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(status_code=400, detail=f"File type {ext!r} not allowed")
    app_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    db.execute("INSERT INTO applications (id, job_id, applicant_id, submitted_at, status) VALUES (?, ?, ?, ?, 'pending')",
               (app_id, job_id, current_user["id"], now))
    for f in files:
        ext = Path(f.filename).suffix.lower()
        stored_name = f"{uuid.uuid4()}{ext}"
        dest = UPLOAD_DIR / stored_name
        with dest.open("wb") as out_file:
            shutil.copyfileobj(f.file, out_file)
        matched = match_document(f.filename, required_docs)
        doc_id = str(uuid.uuid4())
        db.execute("INSERT INTO documents (id, application_id, original_filename, stored_filename, matched_requirement) VALUES (?, ?, ?, ?, ?)",
                   (doc_id, app_id, f.filename, stored_name, matched))
    db.commit()
    app_row = db.execute("SELECT * FROM applications WHERE id=?", (app_id,)).fetchone()
    return _build_app_out(app_row, db)


@app.get("/applications", response_model=List[ApplicationOut])
def list_applications(db: sqlite3.Connection = Depends(get_db), current_user=Depends(get_current_user)):
    if current_user["role"] == "admin":
        rows = db.execute("SELECT * FROM applications ORDER BY submitted_at DESC").fetchall()
    else:
        rows = db.execute("SELECT * FROM applications WHERE applicant_id=? ORDER BY submitted_at DESC",
                          (current_user["id"],)).fetchall()
    return [_build_app_out(r, db) for r in rows]


@app.get("/applications/{app_id}", response_model=ApplicationOut)
def get_application(app_id: str, db: sqlite3.Connection = Depends(get_db), current_user=Depends(get_current_user)):
    row = db.execute("SELECT * FROM applications WHERE id=?", (app_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Application not found")
    if current_user["role"] != "admin" and row["applicant_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    return _build_app_out(row, db)


@app.patch("/applications/{app_id}/status", response_model=ApplicationOut)
def update_application_status(app_id: str, body: StatusUpdateRequest,
                               db: sqlite3.Connection = Depends(get_db), _=Depends(require_admin)):
    valid_statuses = {"pending", "reviewed", "accepted", "rejected"}
    if body.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"status must be one of {valid_statuses}")
    row = db.execute("SELECT * FROM applications WHERE id=?", (app_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Application not found")
    db.execute("UPDATE applications SET status=? WHERE id=?", (body.status, app_id))
    db.commit()
    row = db.execute("SELECT * FROM applications WHERE id=?", (app_id,)).fetchone()
    return _build_app_out(row, db)


@app.delete("/jobs/{job_id}", status_code=204)
def delete_job(job_id: str, db: sqlite3.Connection = Depends(get_db), _=Depends(require_admin)):
    row = db.execute("SELECT id FROM job_posts WHERE id = ?", (job_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Job not found")
    # Remove uploaded files for all applications linked to this job
    app_rows = db.execute("SELECT id FROM applications WHERE job_id = ?", (job_id,)).fetchall()
    for app_row in app_rows:
        doc_rows = db.execute("SELECT stored_filename FROM documents WHERE application_id = ?", (app_row["id"],)).fetchall()
        for doc in doc_rows:
            file_path = UPLOAD_DIR / doc["stored_filename"]
            if file_path.exists():
                file_path.unlink()
        db.execute("DELETE FROM documents WHERE application_id = ?", (app_row["id"],))
    db.execute("DELETE FROM applications WHERE job_id = ?", (job_id,))
    db.execute("DELETE FROM job_posts WHERE id = ?", (job_id,))
    db.commit()


@app.get("/admin/stats")
def get_admin_stats(db: sqlite3.Connection = Depends(get_db), _=Depends(require_admin)):
    total_jobs = db.execute("SELECT COUNT(*) AS c FROM job_posts").fetchone()["c"]
    active_jobs = db.execute("SELECT COUNT(*) AS c FROM job_posts WHERE is_active = 1").fetchone()["c"]
    total_applicants = db.execute("SELECT COUNT(*) AS c FROM users WHERE role = 'applicant'").fetchone()["c"]
    total_applications = db.execute("SELECT COUNT(*) AS c FROM applications").fetchone()["c"]
    pending = db.execute("SELECT COUNT(*) AS c FROM applications WHERE status = 'pending'").fetchone()["c"]
    reviewed = db.execute("SELECT COUNT(*) AS c FROM applications WHERE status = 'reviewed'").fetchone()["c"]
    accepted = db.execute("SELECT COUNT(*) AS c FROM applications WHERE status = 'accepted'").fetchone()["c"]
    rejected = db.execute("SELECT COUNT(*) AS c FROM applications WHERE status = 'rejected'").fetchone()["c"]
    recent = db.execute(
        """
        SELECT a.id, a.status, a.submitted_at, u.name AS applicant_name, j.title AS job_title
        FROM applications a
        JOIN users u ON u.id = a.applicant_id
        JOIN job_posts j ON j.id = a.job_id
        ORDER BY a.submitted_at DESC
        LIMIT 5
        """
    ).fetchall()
    return {
        "total_jobs": total_jobs,
        "active_jobs": active_jobs,
        "total_applicants": total_applicants,
        "total_applications": total_applications,
        "applications_by_status": {
            "pending": pending,
            "reviewed": reviewed,
            "accepted": accepted,
            "rejected": rejected,
        },
        "recent_applications": [
            {
                "id": r["id"],
                "applicant_name": r["applicant_name"],
                "job_title": r["job_title"],
                "status": r["status"],
                "submitted_at": r["submitted_at"],
            }
            for r in recent
        ],
    }


@app.get("/files/{filename}")
def serve_file(filename: str, current_user=Depends(get_current_user)):
    safe_name = Path(filename).name
    file_path = UPLOAD_DIR / safe_name
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(str(file_path))
