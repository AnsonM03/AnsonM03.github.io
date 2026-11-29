using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Portfolio.Api.Dtos;
using Xunit;

namespace Portfolio.Api.Tests;

public class BlogpostsCrudTests
{
    [Theory]
    [InlineData("Editor")]
    [InlineData("Admin")]
    public async Task Blogposts_VolledigeCrud_WerktVoorRol(string role)
    {
        // Arrange
        using var factory = new PortfolioApiFactory();
        await factory.InitializeDatabaseAsync();

        using var writer = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false,
                HandleCookies = true
            }
        );

        // De leesclient blijft anoniem.
        using var reader = factory.CreateClient(
            new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false,
                HandleCookies = false
            }
        );

        await TestUsers.LoginAsRoleAsync(factory, writer, role);

        var original = new BlogpostInputDto
        {
            Titel = "Eerste blogpost",
            Inhoud = "Oorspronkelijke inhoud.",
            Publicatiedatum = new DateTime(2026, 1, 1)
        };

        // Act en Assert: aanmaken.
        using var createResponse = await writer.PostAsJsonAsync(
            "/api/blogposts",
            original
        );

        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var created = await createResponse.Content
            .ReadFromJsonAsync<BlogpostDto>();

        Assert.NotNull(created);
        Assert.True(created.Id > 0);
        AssertMatches(original, created);

        var id = created.Id;

        Assert.NotNull(createResponse.Headers.Location);
        Assert.EndsWith(
            $"/api/blogposts/{id}",
            createResponse.Headers.Location.ToString()
        );

        // Act en Assert: de blogpost staat in de lijst.
        using var listResponse = await reader.GetAsync("/api/blogposts");
        Assert.Equal(HttpStatusCode.OK, listResponse.StatusCode);

        var blogposts = await listResponse.Content
            .ReadFromJsonAsync<List<BlogpostDto>>();

        Assert.NotNull(blogposts);

        var listedBlogpost = Assert.Single(blogposts);
        Assert.Equal(id, listedBlogpost.Id);
        AssertMatches(original, listedBlogpost);

        // Act en Assert: ophalen op Id.
        using var getResponse = await reader.GetAsync(
            $"/api/blogposts/{id}"
        );

        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);

        var retrieved = await getResponse.Content
            .ReadFromJsonAsync<BlogpostDto>();

        Assert.NotNull(retrieved);
        Assert.Equal(id, retrieved.Id);
        AssertMatches(original, retrieved);

        var updated = new BlogpostInputDto
        {
            Titel = "Gewijzigde blogpost",
            Inhoud = "De inhoud is aangepast.",
            Publicatiedatum = new DateTime(2026, 2, 2)
        };

        // Act en Assert: wijzigen.
        using var updateResponse = await writer.PutAsJsonAsync(
            $"/api/blogposts/{id}",
            updated
        );

        Assert.Equal(
            HttpStatusCode.NoContent,
            updateResponse.StatusCode
        );

        // Controleer via GET of alle wijzigingen zijn opgeslagen.
        using var updatedResponse = await reader.GetAsync(
            $"/api/blogposts/{id}"
        );

        Assert.Equal(HttpStatusCode.OK, updatedResponse.StatusCode);

        var retrievedUpdate = await updatedResponse.Content
            .ReadFromJsonAsync<BlogpostDto>();

        Assert.NotNull(retrievedUpdate);
        Assert.Equal(id, retrievedUpdate.Id);
        AssertMatches(updated, retrievedUpdate);

        // Act en Assert: verwijderen.
        using var deleteResponse = await writer.DeleteAsync(
            $"/api/blogposts/{id}"
        );

        Assert.Equal(
            HttpStatusCode.NoContent,
            deleteResponse.StatusCode
        );

        // De verwijderde blogpost mag niet meer gevonden worden.
        using var missingResponse = await reader.GetAsync(
            $"/api/blogposts/{id}"
        );

        Assert.Equal(
            HttpStatusCode.NotFound,
            missingResponse.StatusCode
        );

        // Ook de lijst moet weer leeg zijn.
        using var finalListResponse = await reader.GetAsync(
            "/api/blogposts"
        );

        Assert.Equal(HttpStatusCode.OK, finalListResponse.StatusCode);

        var remaining = await finalListResponse.Content
            .ReadFromJsonAsync<List<BlogpostDto>>();

        Assert.NotNull(remaining);
        Assert.Empty(remaining);
    }

    private static void AssertMatches(
        BlogpostInputDto expected,
        BlogpostDto actual)
    {
        Assert.Equal(expected.Titel, actual.Titel);
        Assert.Equal(expected.Inhoud, actual.Inhoud);
        Assert.Equal<DateTime?>(
            expected.Publicatiedatum,
            actual.Publicatiedatum
        );
    }
}