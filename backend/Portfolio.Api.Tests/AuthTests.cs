using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Portfolio.Api.Tests;

public class AuthTests
{
    [Fact]
    public async Task Register_BestaandEmail_Geeft400()
    {
        // Arrange
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();
        using var client = CreateClient(factory);

        var account = await RegisterGuestAsync(client);
        var otherPassword = $"Ander1!{Guid.NewGuid():N}";

        // Act: registreer hetzelfde e-mailadres opnieuw.
        using var response = await client.PostAsJsonAsync(
            "/api/auth/register",
            new
            {
                email = account.Email,
                password = otherPassword
            }
        );

        // Assert: er volgt een foutmelding.
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var body = await response.Content
            .ReadFromJsonAsync<JsonElement>();

        Assert.True(body.GetProperty("errors").GetArrayLength() > 0);

        // Het oorspronkelijke account blijft bestaan.
        using var scope = factory.Services.CreateScope();

        var userManager = scope.ServiceProvider
            .GetRequiredService<UserManager<IdentityUser>>();

        var user = Assert.Single(
            userManager.Users.Where(user => user.Email == account.Email)
        );

        // Het oorspronkelijke wachtwoord is niet overschreven.
        Assert.True(
        await userManager.CheckPasswordAsync(user, account.Password)
        );
    }

    [Fact]
    public async Task Login_OnbekendEmail_Geeft401()
    {
        // Arrange
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();
        using var client = CreateClient(factory);

        // Dit account is niet geregistreerd.
        var email = $"{Guid.NewGuid():N}@example.com";
        var password = $"Test1!{Guid.NewGuid():N}";

        // Act
        using var response = await client.PostAsJsonAsync(
        "/api/auth/login",
        new { email, password }
        );

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.False(response.Headers.Contains("Set-Cookie"));
    }
    [Fact]
    public async Task Register_MaaktGebruikerMetAlleenGastrol()
    {
        // Arrange
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();
        using var client = CreateClient(factory);

        var email = $"{Guid.NewGuid():N}@example.com";
        var password = $"Test1!{Guid.NewGuid():N}";

        // Act: probeer ook zelf een hogere rol mee te sturen.
        using var response = await client.PostAsJsonAsync(
            "/api/auth/register",
            new
            {
                email,
                password,
                role = "Admin"
            }
        );

        // Assert: de registratie slaagt, maar de rol blijft Gast.
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var body = await response.Content
            .ReadFromJsonAsync<JsonElement>();

        Assert.Equal(email, body.GetProperty("email").GetString());
        Assert.Equal("Gast", body.GetProperty("role").GetString());

        // Controleer ook wat daadwerkelijk is opgeslagen.
        using var scope = factory.Services.CreateScope();

        var userManager = scope.ServiceProvider
            .GetRequiredService<UserManager<IdentityUser>>();

        var user = await userManager.FindByEmailAsync(email);

        Assert.NotNull(user);
        Assert.Equal(user.Id, body.GetProperty("id").GetString());

        var roles = await userManager.GetRolesAsync(user);

        Assert.Equal("Gast", Assert.Single(roles));
    }

    [Fact]
    public async Task Login_JuisteGegevens_GeeftWerkendeCookie()
    {
        // Arrange
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();
        using var client = CreateClient(factory);

        var account = await RegisterGuestAsync(client);

        // Act
        using var loginResponse = await client.PostAsJsonAsync(
            "/api/auth/login",
            new
            {
                email = account.Email,
                password = account.Password
            }
        );

        // Assert: login geeft een cookie terug.
        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);
        Assert.True(loginResponse.Headers.Contains("Set-Cookie"));

        // Dezelfde client stuurt de cookie automatisch mee.
        using var logoutResponse = await client.PostAsync(
            "/api/auth/logout",
            content: null
        );

        Assert.Equal(
            HttpStatusCode.NoContent,
            logoutResponse.StatusCode
        );

        // Na uitloggen is de beveiligde route niet meer toegankelijk.
        using var secondLogoutResponse = await client.PostAsync(
            "/api/auth/logout",
            content: null
        );

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            secondLogoutResponse.StatusCode
        );
    }

    [Fact]
    public async Task Login_VerkeerdWachtwoord_Geeft401()
    {
        // Arrange
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();
        using var client = CreateClient(factory);

        var account = await RegisterGuestAsync(client);

        // Act
        using var response = await client.PostAsJsonAsync(
            "/api/auth/login",
            new
            {
                email = account.Email,
                password = $"Onjuist-{account.Password}"
            }
        );

        // Assert
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.False(response.Headers.Contains("Set-Cookie"));

        // Controleer dat de client daadwerkelijk niet is aangemeld.
        using var logoutResponse = await client.PostAsync(
            "/api/auth/logout",
            content: null
        );

        Assert.Equal(
            HttpStatusCode.Unauthorized,
            logoutResponse.StatusCode
        );
    }

    private static HttpClient CreateClient(
        PortfolioApiFactory factory)
    {
        return factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false,
                HandleCookies = true
            }
        );
    }

    private static async Task<(string Email, string Password)>
        RegisterGuestAsync(HttpClient client)
    {
        var email = $"{Guid.NewGuid():N}@example.com";
        var password = $"Test1!{Guid.NewGuid():N}";

        using var response = await client.PostAsJsonAsync(
            "/api/auth/register",
            new { email, password }
        );

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        return (email, password);
    }
}