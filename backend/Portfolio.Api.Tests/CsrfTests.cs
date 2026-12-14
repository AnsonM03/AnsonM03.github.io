using System.Net;
using System.Net.Http.Json;
using Xunit;

namespace Portfolio.Api.Tests;

public class CsrfTests
{
    [Fact]
    public async Task Register_ZonderToken_WeigertRequest()
    {
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();
        using var client = factory.CreateClientWithoutCsrf();
        using var response = await client.PostAsJsonAsync("/api/auth/register",
            new { email = "csrf@example.com", password = "Test1!password" });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_MetValsToken_WeigertRequest()
    {
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();
        using var client = factory.CreateClientWithoutCsrf();
        using var tokenResponse = await client.GetAsync("/api/auth/csrf");
        tokenResponse.EnsureSuccessStatusCode();
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", "invalid");
        using var response = await client.PostAsJsonAsync("/api/auth/register",
            new { email = "csrf@example.com", password = "Test1!password" });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
