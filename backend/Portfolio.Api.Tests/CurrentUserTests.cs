using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Portfolio.Api.Tests;

public class CurrentUserTests
{
    [Fact]
    public async Task Me_ZonderLogin_Geeft401()
    {
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();
        using var client = CreateClient(factory);
        using var response = await client.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("Editor", "Admin")]
    [InlineData("Admin", "Editor")]
    public async Task Me_IngelogdeBeheerder_ToontCookieRollen(string role, string otherRole)
    {
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();
        using var client = CreateClient(factory);
        await TestUsers.LoginAsRoleAsync(factory, client, role);

        using var response = await client.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var user = await response.Content.ReadFromJsonAsync<JsonElement>();
        var roles = user.GetProperty("roles").EnumerateArray()
            .Select(item => item.GetString()).ToArray();
        Assert.Contains(role, roles);
        Assert.DoesNotContain(otherRole, roles);
        Assert.False(string.IsNullOrEmpty(user.GetProperty("email").GetString()));
        Assert.True(response.Headers.CacheControl?.NoStore == true);
        Assert.False(user.TryGetProperty("passwordHash", out _));
    }

    [Fact]
    public async Task Me_Gast_BlijftHerkenbaarEnVerdwijntNaLogout()
    {
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();
        using var client = CreateClient(factory);
        var email = $"{Guid.NewGuid():N}@example.com";
        var password = $"Test1!{Guid.NewGuid():N}";
        using var registration = await client.PostAsJsonAsync(
            "/api/auth/register", new { email, password });
        Assert.Equal(HttpStatusCode.Created, registration.StatusCode);
        using var login = await client.PostAsJsonAsync(
            "/api/auth/login", new { email, password });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);

        for (var attempt = 0; attempt < 2; attempt++)
        {
            using var response = await client.GetAsync("/api/auth/me");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var user = await response.Content.ReadFromJsonAsync<JsonElement>();
            Assert.Equal(email, user.GetProperty("email").GetString());
            Assert.Equal("Gast", Assert.Single(user.GetProperty("roles")
                .EnumerateArray()).GetString());
        }

        using var logout = await client.PostAsync("/api/auth/logout", null);
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);
        using var afterLogout = await client.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, afterLogout.StatusCode);
    }

    [Fact]
    public async Task Me_VerwijderdeGebruiker_Geeft401()
    {
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();
        using var client = CreateClient(factory);
        await TestUsers.LoginAsRoleAsync(factory, client, "Editor");
        using var before = await client.GetAsync("/api/auth/me");
        var body = await before.Content.ReadFromJsonAsync<JsonElement>();
        var id = body.GetProperty("id").GetString();
        using (var scope = factory.Services.CreateScope())
        {
            var users = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();
            var user = await users.FindByIdAsync(id!);
            Assert.NotNull(user);
            Assert.True((await users.DeleteAsync(user)).Succeeded);
        }
        using var response = await client.GetAsync("/api/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    private static HttpClient CreateClient(PortfolioApiFactory factory) =>
        factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            AllowAutoRedirect = false,
            HandleCookies = true
        });
}
