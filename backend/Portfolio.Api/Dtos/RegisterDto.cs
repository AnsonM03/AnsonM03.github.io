using System.ComponentModel.DataAnnotations;

namespace Portfolio.Api.Dtos;

public class RegisterDto
{
    [Required(ErrorMessage = "Vul je e-mailadres in.")]
    [EmailAddress(ErrorMessage = "Vul een geldig e-mailadres in.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vul een wachtwoord in.")]
    [MinLength(6, ErrorMessage = "Gebruik minimaal 6 tekens.")]
    public string Password { get; set; } = string.Empty;
}