using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Portfolio.Api.Dtos;
using Xunit;

namespace Portfolio.Api.Tests;

public class ProjectsCrudTests
{
    [Theory]
    [InlineData("Editor")]
    [InlineData("Admin")]
    public async Task Projecten_VolledigeCrud_WerktVoorRol(string role)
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

        var original = new ProjectInputDto
        {
            Titel = "Eerste project",
            Beschrijving = "Oorspronkelijke beschrijving.",
            Categorie = "Web",
            GitHubUrl = "https://github.com/AnsonM03/AnsonM03.github.io",
            Datum = new DateTime(2026, 1, 1)
        };

        // Act en Assert: aanmaken.
        using var createResponse = await writer.PostAsJsonAsync(
            "/api/projects",
            original
        );

        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var created = await createResponse.Content
            .ReadFromJsonAsync<ProjectDto>();

        Assert.NotNull(created);
        Assert.True(created.Id > 0);
        AssertMatches(original, created);

        var id = created.Id;

        Assert.NotNull(createResponse.Headers.Location);
        Assert.EndsWith(
            $"/api/projects/{id}",
            createResponse.Headers.Location.ToString()
        );

        // Act en Assert: het project staat in de lijst.
        using var listResponse = await reader.GetAsync("/api/projects");
        Assert.Equal(HttpStatusCode.OK, listResponse.StatusCode);

        var projects = await listResponse.Content
            .ReadFromJsonAsync<List<ProjectDto>>();

        Assert.NotNull(projects);

        var listedProject = Assert.Single(projects);
        Assert.Equal(id, listedProject.Id);
        AssertMatches(original, listedProject);

        // Act en Assert: ophalen op Id.
        using var getResponse = await reader.GetAsync(
            $"/api/projects/{id}"
        );

        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);

        var retrieved = await getResponse.Content
            .ReadFromJsonAsync<ProjectDto>();

        Assert.NotNull(retrieved);
        Assert.Equal(id, retrieved.Id);
        AssertMatches(original, retrieved);

        var updated = new ProjectInputDto
        {
            Titel = "Gewijzigd project",
            Beschrijving = "De beschrijving is aangepast.",
            Categorie = "Software",
            GitHubUrl = "https://github.com/AnsonM03/Flores-Fuertes",
            Datum = new DateTime(2026, 2, 2)
        };

        // Act en Assert: wijzigen.
        using var updateResponse = await writer.PutAsJsonAsync(
            $"/api/projects/{id}",
            updated
        );

        Assert.Equal(
            HttpStatusCode.NoContent,
            updateResponse.StatusCode
        );

        // Controleer via GET of alle wijzigingen zijn opgeslagen.
        using var updatedResponse = await reader.GetAsync(
            $"/api/projects/{id}"
        );

        Assert.Equal(HttpStatusCode.OK, updatedResponse.StatusCode);

        var retrievedUpdate = await updatedResponse.Content
            .ReadFromJsonAsync<ProjectDto>();

        Assert.NotNull(retrievedUpdate);
        Assert.Equal(id, retrievedUpdate.Id);
        AssertMatches(updated, retrievedUpdate);

        // Act en Assert: verwijderen.
        using var deleteResponse = await writer.DeleteAsync(
            $"/api/projects/{id}"
        );

        Assert.Equal(
            HttpStatusCode.NoContent,
            deleteResponse.StatusCode
        );

        // Het verwijderde project mag niet meer gevonden worden.
        using var missingResponse = await reader.GetAsync(
            $"/api/projects/{id}"
        );

        Assert.Equal(
            HttpStatusCode.NotFound,
            missingResponse.StatusCode
        );

        // Ook de lijst moet weer leeg zijn.
        using var finalListResponse = await reader.GetAsync(
            "/api/projects"
        );

        Assert.Equal(HttpStatusCode.OK, finalListResponse.StatusCode);

        var remaining = await finalListResponse.Content
            .ReadFromJsonAsync<List<ProjectDto>>();

        Assert.NotNull(remaining);
        Assert.Empty(remaining);
    }

    private static void AssertMatches(
        ProjectInputDto expected,
        ProjectDto actual)
    {
        Assert.Equal(expected.Titel, actual.Titel);
        Assert.Equal(expected.Beschrijving, actual.Beschrijving);
        Assert.Equal(expected.Categorie, actual.Categorie);
        Assert.Equal(expected.GitHubUrl, actual.GitHubUrl);
        Assert.Equal<DateTime?>(expected.Datum, actual.Datum);
    }
}