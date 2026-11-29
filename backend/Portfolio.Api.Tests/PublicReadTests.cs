using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace Portfolio.Api.Tests;

public class PublicReadTests
{
    [Theory]
    [InlineData("/api/projects")]
    [InlineData("/api/blogposts")]
    public async Task GetAll_ZonderAanmelding_GeeftLegeLijst(
        string url)
    {
        // Arrange: maak een eigen testomgeving en lege database.
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();

        using var client = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false
            }
        );

        // Act: vraag de gegevens op zonder in te loggen.
        using var response = await client.GetAsync(url);

        // Assert: controleer statuscode en responsegegevens.
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var content = await response.Content.ReadAsStringAsync();

        using var json = JsonDocument.Parse(content);

        Assert.Equal(
            JsonValueKind.Array,
            json.RootElement.ValueKind
        );

        Assert.Equal(0, json.RootElement.GetArrayLength());
    }
}