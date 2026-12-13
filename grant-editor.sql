DECLARE @Email AS NVARCHAR (256) = N'test@example.com';

DECLARE @UserId AS NVARCHAR (450) = (SELECT Id
                                     FROM   dbo.AspNetUsers
                                     WHERE  NormalizedEmail = UPPER(@Email));

DECLARE @RoleId AS NVARCHAR (450) = (SELECT Id
                                     FROM   dbo.AspNetRoles
                                     WHERE  NormalizedName = N'EDITOR');

IF @UserId IS NULL
    THROW 50001, 'Gebruiker niet gevonden.', 1;

IF @RoleId IS NULL
    THROW 50002, 'De rol Editor bestaat niet.', 1;

IF NOT EXISTS (SELECT 1
               FROM   dbo.AspNetUserRoles
               WHERE  UserId = @UserId
                      AND RoleId = @RoleId)
    BEGIN
        INSERT  INTO dbo.AspNetUserRoles (
            UserId,
            RoleId
        )
        VALUES                           (@UserId, @RoleId);
    END

SELECT u.Email,
       r.Name AS Rol
FROM   dbo.AspNetUsers AS u
       INNER JOIN
       dbo.AspNetUserRoles AS ur
       ON ur.UserId = u.Id
       INNER JOIN
       dbo.AspNetRoles AS r
       ON r.Id = ur.RoleId
WHERE  u.Id = @UserId;