using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Portfolio.Api.Tests;

public static class TestUsers
{
    public static async Task LoginAsRoleAsync(
        PortfolioApiFactory factory,
        HttpClient client,
        string role)
    {
        var email = $"{Guid.NewGuid():N}@example.com";
        var password = $"Test1!{Guid.NewGuid():N}";

        // Registreer via de echte API.
        using var registerResponse = await client.PostAsJsonAsync(
            "/api/auth/register",
            new { email, password }
        );

        Assert.Equal(
            HttpStatusCode.Created,
            registerResponse.StatusCode
        );

        // Geef uitsluitend in de testdatabase de gewenste rol.
        using (var scope = factory.Services.CreateScope())
        {
            var userManager = scope.ServiceProvider
                .GetRequiredService<UserManager<IdentityUser>>();

            var user = await userManager.FindByEmailAsync(email);
            Assert.NotNull(user);

            var result = await userManager.AddToRoleAsync(user, role);

            Assert.True(
                result.Succeeded,
                string.Join(", ", result.Errors.Select(e => e.Description))
            );

            var roles = await userManager.GetRolesAsync(user);
            Assert.Contains(role, roles);

            var otherRole = role == "Admin" ? "Editor" : "Admin";
            Assert.DoesNotContain(otherRole, roles);
        }

        // Log daarna in, zodat de cookie de nieuwe rol bevat.
        using var loginResponse = await client.PostAsJsonAsync(
            "/api/auth/login",
            new { email, password }
        );

        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);
    }
}