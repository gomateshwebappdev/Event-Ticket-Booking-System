from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import create_access_token, get_current_user, hash_password, verify_password
from app.database import query_one, run_sql, sql_string
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserResponse

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest):
    normalized_email = str(payload.email).lower().strip()
    existing = query_one(
        "SELECT row_to_json(t) FROM (SELECT user_id FROM users "
        f"WHERE email = {sql_string(normalized_email)}) t"
    )
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists")

    user = query_one(
        "WITH inserted AS ("
        "INSERT INTO users (full_name, email, password_hash, role) "
        f"VALUES ({sql_string(payload.full_name.strip())}, {sql_string(normalized_email)}, "
        f"{sql_string(hash_password(payload.password))}, 'user') "
        "RETURNING user_id, full_name, email, role"
        ") SELECT row_to_json(t) FROM inserted t"
    )
    if not user:
        raise HTTPException(status_code=500, detail="User registration failed")

    return TokenResponse(
        access_token=create_access_token(user),
        user=UserResponse.parse_obj(user),
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest):
    normalized_email = str(payload.email).lower().strip()
    user = query_one(
        "SELECT row_to_json(t) FROM ("
        "SELECT user_id, full_name, email, role, password_hash "
        "FROM users "
        f"WHERE email = {sql_string(normalized_email)}"
        ") t"
    )
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    return TokenResponse(
        access_token=create_access_token(user),
        user=UserResponse.parse_obj(user),
    )


@router.get("/me", response_model=UserResponse)
def me(current_user: dict = Depends(get_current_user)):
    return current_user
