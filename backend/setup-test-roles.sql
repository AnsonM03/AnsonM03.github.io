-- Alleen voor het inrichten van aparte lokale testaccounts in PortfolioLocal.
-- Registreer de accounts eerst via de app. Kies zelf hun wachtwoorden.
-- Dit script maakt geen accounts aan en verwijdert geen bestaande rollen.
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @Assignments TABLE (
    Email nvarchar(256) NOT NULL PRIMARY KEY,
    RoleName nvarchar(256) NOT NULL
);

INSERT INTO @Assignments (Email, RoleName)
VALUES
    (N'editor@portfolio.test', N'Editor'),
    (N'admin@portfolio.test', N'Admin');

IF EXISTS (
    SELECT 1
    FROM @Assignments AS a
    LEFT JOIN dbo.AspNetUsers AS u ON u.NormalizedEmail = UPPER(a.Email)
    WHERE u.Id IS NULL
)
    THROW 50001, 'Registreer eerst editor@portfolio.test en admin@portfolio.test via de app.', 1;

IF EXISTS (
    SELECT 1
    FROM @Assignments AS a
    LEFT JOIN dbo.AspNetRoles AS r ON r.NormalizedName = UPPER(a.RoleName)
    WHERE r.Id IS NULL
)
    THROW 50002, 'Een beheerrol ontbreekt. Start eerst de API in Development.', 1;

-- Zo toont de Admin-test aan dat de Admin-rol zelfstandig toegang geeft.
IF EXISTS (
    SELECT 1
    FROM @Assignments AS a
    INNER JOIN dbo.AspNetUsers AS u ON u.NormalizedEmail = UPPER(a.Email)
    INNER JOIN dbo.AspNetUserRoles AS ur ON ur.UserId = u.Id
    INNER JOIN dbo.AspNetRoles AS r ON r.Id = ur.RoleId
    WHERE (a.RoleName = N'Admin' AND r.NormalizedName = N'EDITOR')
       OR (a.RoleName = N'Editor' AND r.NormalizedName = N'ADMIN')
)
    THROW 50003, 'Een testaccount heeft al de andere beheerrol. Gebruik aparte nieuwe testaccounts.', 1;

BEGIN TRANSACTION;

INSERT INTO dbo.AspNetUserRoles (UserId, RoleId)
SELECT u.Id, r.Id
FROM @Assignments AS a
INNER JOIN dbo.AspNetUsers AS u ON u.NormalizedEmail = UPPER(a.Email)
INNER JOIN dbo.AspNetRoles AS r ON r.NormalizedName = UPPER(a.RoleName)
WHERE NOT EXISTS (
    SELECT 1
    FROM dbo.AspNetUserRoles AS existing
    WHERE existing.UserId = u.Id AND existing.RoleId = r.Id
);

COMMIT TRANSACTION;

SELECT u.Email, r.Name AS Rol
FROM dbo.AspNetUsers AS u
INNER JOIN dbo.AspNetUserRoles AS ur ON ur.UserId = u.Id
INNER JOIN dbo.AspNetRoles AS r ON r.Id = ur.RoleId
WHERE u.NormalizedEmail IN (
    N'GUEST@PORTFOLIO.TEST',
    N'EDITOR@PORTFOLIO.TEST',
    N'ADMIN@PORTFOLIO.TEST'
)
ORDER BY u.Email, r.Name;
GO
