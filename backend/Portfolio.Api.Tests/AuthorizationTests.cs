using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Portfolio.Api.Data;
using Xunit;

namespace Portfolio.Api.Tests;

public class AuthorizationTests
{
    [Theory]
    [InlineData("POST", "/api/projects")]
    [InlineData("PUT", "/api/projects/1")]
    [InlineData("DELETE", "/api/projects/1")]
    [InlineData("POST", "/api/blogposts")]
    [InlineData("PUT", "/api/blogposts/1")]
    [InlineData("DELETE", "/api/blogposts/1")]
    public async Task Schrijven_ZonderJuisteRol_WordtGeweigerd(
        string method,
        string url)
    {
        // Arrange: nieuwe testomgeving zonder aangemelde gebruiker.
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();

        using var client = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false,
                HandleCookies = true
            }
        );

        // Act: stuur het verzoek zonder aanmelding.
        using var anonymousRequest = CreateWriteRequest(method, url);
        using var anonymousResponse =
            await client.SendAsync(anonymousRequest);

        // Assert
        Assert.Equal(
            HttpStatusCode.Unauthorized,
            anonymousResponse.StatusCode
        );

        // Arrange: registreer een Gast en log werkelijk in.
        await LoginAsGuestAsync(client);

        // Act: stuur een nieuw verzoek met de authenticatiecookie.
        using var guestRequest = CreateWriteRequest(method, url);
        using var guestResponse = await client.SendAsync(guestRequest);

        // Assert
        Assert.Equal(
            HttpStatusCode.Forbidden,
            guestResponse.StatusCode
        );

        // Controleer dat geen projecten of blogposts zijn aangemaakt.
        using var scope = factory.Services.CreateScope();

        var context = scope.ServiceProvider
            .GetRequiredService<PortfolioDbContext>();

        Assert.False(await context.Projects.AnyAsync());
        Assert.False(await context.Blogposts.AnyAsync());
    }

    private static HttpRequestMessage CreateWriteRequest(
        string method,
        string url)
    {
        var request = new HttpRequestMessage(
            new HttpMethod(method),
            url
        );

        // DELETE heeft geen JSON-inhoud nodig.
        if (method == "DELETE")
        {
            return request;
        }

        if (url.StartsWith("/api/projects"))
        {
            request.Content = JsonContent.Create(new
            {
                titel = "Autorisatietest",
                beschrijving = "Dit verzoek moet worden geweigerd.",
                categorie = "Test",
                gitHubUrl = "https://github.com/AnsonM03/AnsonM03.github.io",
                datum = new DateTime(2026, 1, 1)
            });
        }
        else
        {
            request.Content = JsonContent.Create(new
            {
                titel = "Autorisatietest",
                inhoud = "Dit verzoek moet worden geweigerd.",
                publicatiedatum = new DateTime(2026, 1, 1)
            });
        }

        return request;
    }

    private static async Task LoginAsGuestAsync(HttpClient client)
    {
        var email = $"{Guid.NewGuid():N}@example.com";
        var password = $"Test1!{Guid.NewGuid():N}";

        using var registerResponse = await client.PostAsJsonAsync(
            "/api/auth/register",
            new { email, password }
        );

        Assert.Equal(
            HttpStatusCode.Created,
            registerResponse.StatusCode
        );

        using var loginResponse = await client.PostAsJsonAsync(
            "/api/auth/login",
            new { email, password }
        );

        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);
    }
}