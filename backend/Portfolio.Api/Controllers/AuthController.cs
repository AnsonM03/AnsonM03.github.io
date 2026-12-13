using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Portfolio.Api.Data;
using Portfolio.Api.Dtos;

namespace Portfolio.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly UserManager<IdentityUser> _userManager;
    private readonly SignInManager<IdentityUser> _signInManager;
    private readonly PortfolioDbContext _context;

    public AuthController(UserManager<IdentityUser> userManager, SignInManager<IdentityUser> signInManager, PortfolioDbContext context)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _context = context;
    }

    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<IActionResult> Register(
        [FromBody] RegisterDto input)
    {
        // Gebruiker en rolkoppeling moeten samen worden opgeslagen.
        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        var email = input.Email.Trim();

        var user = new IdentityUser
        {
            UserName = email,
            Email = email
        };

        var createResult = await _userManager.CreateAsync(
            user,
            input.Password
        );

        if (!createResult.Succeeded)
        {
            return BadRequest(new
            {
                errors = createResult.Errors
                    .Select(error => error.Description)
            });
        }

        // De server bepaalt de rol bij publieke registratie.
        var roleResult = await _userManager.AddToRoleAsync(
            user,
            "Gast"
        );

        if (!roleResult.Succeeded)
        {
            return Problem(
                detail: "De gebruiker kon niet aan de rol Gast worden gekoppeld.",
                statusCode: StatusCodes.Status500InternalServerError
            );
        }

        await transaction.CommitAsync();

        return StatusCode(StatusCodes.Status201Created, new
        {
            id = user.Id,
            email = user.Email,
            role = "Gast"
        });
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto input)
    {
        var user = await _userManager.FindByEmailAsync(
            input.Email.Trim()
        );

        if (user is null)
        {
            return Unauthorized(new
            {
                message = "E-mailadres of wachtwoord is onjuist."
            });
        }

        var result = await _signInManager.PasswordSignInAsync(
            user,
            input.Password,
            isPersistent: false,
            lockoutOnFailure: true
        );

        if (!result.Succeeded)
        {
            return Unauthorized(new
            {
                message = "E-mailadres of wachtwoord is onjuist."
            });
        }

        return Ok(new
        {
            message = "Je bent ingelogd."
        });
    }

    [Authorize]
    [HttpGet("me")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> Me()
    {
        var user = await _userManager.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized();
        }

        // Dezelfde rollen als waarmee de autorisatiecookie rekent.
        var roles = User.FindAll(ClaimTypes.Role)
            .Select(claim => claim.Value)
            .Distinct()
            .ToArray();

        return Ok(new
        {
            id = user.Id,
            email = user.Email,
            roles
        });
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await _signInManager.SignOutAsync();

        return NoContent();
    }
}