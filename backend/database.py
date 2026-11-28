from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from core.config import settings

engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
    connect_args={"check_same_thread": False} if "sqlite" in settings.DATABASE_URL else {},
)

AsyncSessionLocal = async_sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)


class Base(DeclarativeBase):
    pass


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def init_db():
    from models import user, task, calendar_event, memory, document, analytics
    from core.security import hash_password
    from sqlalchemy import select
    
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        
    # Auto-seed Aurafarmer superadmin
    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(user.User).where(
                (user.User.name == "Aurafarmer") | 
                (user.User.email == "aurafarmer@aura.internal")
            )
        )
        admin_user = result.scalar_one_or_none()
        if not admin_user:
            admin_user = user.User(
                name="Aurafarmer",
                email="aurafarmer@aura.internal",
                hashed_password=hash_password("aurafarmer@1"),
                is_admin=True,
                role="admin",
                is_active=True,
            )
            session.add(admin_user)
            await session.commit()
        else:
            admin_user.hashed_password = hash_password("aurafarmer@1")
            admin_user.is_admin = True
            admin_user.role = "admin"
            await session.commit()
