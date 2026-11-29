using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Portfolio.Api.Data;
using Xunit;

namespace Portfolio.Api.Tests;

public class ErrorHandlingTests
{
    [Theory]
    [InlineData("GET", "/api/projects")]
    [InlineData("PUT", "/api/projects")]
    [InlineData("DELETE", "/api/projects")]
    [InlineData("GET", "/api/blogposts")]
    [InlineData("PUT", "/api/blogposts")]
    [InlineData("DELETE", "/api/blogposts")]
    public async Task OnbekendId_Geeft404(
        string method,
        string baseUrl)
    {
        // Arrange: deze database bevat nog geen projecten of blogposts.
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();

        using var client = CreateClient(factory);

        // Schrijfacties moeten eerst door de autorisatiecontrole komen.
        if (method != "GET")
        {
            await TestUsers.LoginAsRoleAsync(factory, client, "Editor");
        }

        using var request = new HttpRequestMessage(
            new HttpMethod(method),
            $"{baseUrl}/999999"
        );

        if (method == "PUT")
        {
            request.Content = JsonContent.Create(
                CreateValidPayload(baseUrl)
            );
        }

        // Act
        using var response = await client.SendAsync(request);

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);

        using var scope = factory.Services.CreateScope();
        var context = scope.ServiceProvider
            .GetRequiredService<PortfolioDbContext>();

        Assert.False(await context.Projects.AnyAsync());
        Assert.False(await context.Blogposts.AnyAsync());
    }

    [Theory]
    [InlineData("POST", "/api/projects", "titel")]
    [InlineData("POST", "/api/projects", "datum")]
    [InlineData("PUT", "/api/projects", "titel")]
    [InlineData("PUT", "/api/projects", "datum")]
    [InlineData("POST", "/api/blogposts", "titel")]
    [InlineData("POST", "/api/blogposts", "publicatiedatum")]
    [InlineData("PUT", "/api/blogposts", "titel")]
    [InlineData("PUT", "/api/blogposts", "publicatiedatum")]
    public async Task OngeldigeInvoer_Geeft400_EnBehoudtGegevens(
        string method,
        string baseUrl,
        string invalidField)
    {
        // Arrange
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();

        using var client = CreateClient(factory);
        await TestUsers.LoginAsRoleAsync(factory, client, "Editor");

        var original = CreateValidPayload(baseUrl);
        var url = baseUrl;
        int? existingId = null;

        // Voor PUT maken we eerst een geldig item aan.
        if (method == "PUT")
        {
            using var createResponse = await client.PostAsJsonAsync(
                baseUrl,
                original
            );

            Assert.Equal(
                HttpStatusCode.Created,
                createResponse.StatusCode
            );

            var created = await createResponse.Content
                .ReadFromJsonAsync<JsonElement>();

            existingId = created.GetProperty("id").GetInt32();
            url = $"{baseUrl}/{existingId}";
        }

        // Maak een gewijzigde kopie van de oorspronkelijke gegevens.
        var invalidPayload = (JsonObject)original.DeepClone();
        invalidPayload["titel"] = "Gewijzigde titel";

        var contentField = baseUrl == "/api/projects"
            ? "beschrijving"
            : "inhoud";

        invalidPayload[contentField] =
            "Deze wijziging mag niet worden opgeslagen.";

        // Een lege titel of ontbrekende datum is ongeldig.
        invalidPayload[invalidField] = invalidField == "titel"
            ? JsonValue.Create("")
            : null;

        using var request = new HttpRequestMessage(
            new HttpMethod(method),
            url
        )
        {
            Content = JsonContent.Create(invalidPayload)
        };

        // Act
        using var response = await client.SendAsync(request);

        // Assert: controleer de status en de veldfout.
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var problem = await response.Content
            .ReadFromJsonAsync<JsonElement>();

        Assert.True(problem.TryGetProperty("errors", out var errors));

        Assert.Contains(
            errors.EnumerateObject(),
            error => error.Name.Equals(
                invalidField,
                StringComparison.OrdinalIgnoreCase
            )
        );

        // Lees terug wat daadwerkelijk via de API beschikbaar is.
        using var listResponse = await client.GetAsync(baseUrl);
        Assert.Equal(HttpStatusCode.OK, listResponse.StatusCode);

        var items = await listResponse.Content
            .ReadFromJsonAsync<JsonElement>();

        Assert.Equal(JsonValueKind.Array, items.ValueKind);

        if (existingId is null)
        {
            // Een ongeldige POST mag geen item aanmaken.
            Assert.Equal(0, items.GetArrayLength());
        }
        else
        {
            // Een ongeldige PUT mag niets wijzigen of verwijderen.
            var item = Assert.Single(items.EnumerateArray());

            Assert.Equal(
                existingId.Value,
                item.GetProperty("id").GetInt32()
            );

            AssertMatches(original, item);
        }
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

    private static JsonObject CreateValidPayload(string baseUrl)
    {
        if (baseUrl == "/api/projects")
        {
            return new JsonObject
            {
                ["titel"] = "Oorspronkelijk project",
                ["beschrijving"] = "Oorspronkelijke beschrijving.",
                ["categorie"] = "Test",
                ["gitHubUrl"] =
                    "https://github.com/AnsonM03/AnsonM03.github.io",
                ["datum"] = "2026-01-01T00:00:00"
            };
        }

        return new JsonObject
        {
            ["titel"] = "Oorspronkelijke blogpost",
            ["inhoud"] = "Oorspronkelijke inhoud.",
            ["publicatiedatum"] = "2026-01-01T00:00:00"
        };
    }

    private static void AssertMatches(
        JsonObject expected,
        JsonElement actual)
    {
        var expectedJson = JsonSerializer.SerializeToElement(expected);

        foreach (var property in expectedJson.EnumerateObject())
        {
            var actualValue = actual.GetProperty(property.Name);

            if (property.Name is "datum" or "publicatiedatum")
            {
                Assert.Equal(
                    property.Value.GetDateTime(),
                    actualValue.GetDateTime()
                );
            }
            else
            {
                Assert.Equal(
                    property.Value.GetString(),
                    actualValue.GetString()
                );
            }
        }
    }
}