using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using Portfolio.Api.Data;

namespace Portfolio.Api.Tests;

public class PortfolioApiFactory : WebApplicationFactory<Program>
{
    private readonly SqliteConnection _connection =
        new("Data Source=:memory:");

    public PortfolioApiFactory()
    {
        _connection.Open();
    }

    protected override IHost CreateHost(IHostBuilder builder)
    {
        // Program.cs verwacht bij het starten een connectionstring.
        // De databaseverbinding vervangen we hieronder door SQLite.
        builder.ConfigureHostConfiguration(configuration =>
        {
            configuration.AddInMemoryCollection(
                new Dictionary<string, string?>
                {
                    ["ConnectionStrings:PortfolioDatabase"] =
                        "UnusedInTests"
                }
            );
        });

        return base.CreateHost(builder);
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureTestServices(services =>
        {
            // Verwijder de gewone databaseconfiguratie.
            services.RemoveAll<PortfolioDbContext>();
            services.RemoveAll<DbContextOptions<PortfolioDbContext>>();
            services.RemoveAll<
                IDbContextOptionsConfiguration<PortfolioDbContext>>();

            // Gebruik voor deze testomgeving SQLite.
            services.AddDbContext<PortfolioDbContext>(options =>
                options.UseSqlite(_connection)
            );
        });
    }

    public async Task InitializeDatabaseAsync()
    {
        using var scope = Services.CreateScope();

        var context = scope.ServiceProvider
            .GetRequiredService<PortfolioDbContext>();

        if (!context.Database.IsSqlite())
        {
            throw new InvalidOperationException(
                "De tests mogen alleen SQLite gebruiken."
            );
        }

        await context.Database.EnsureCreatedAsync();

        // Maak Gast, Editor en Admin aan in de testdatabase.
        await RoleSeeder.SeedAsync(Services);
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);

        if (disposing)
        {
            _connection.Dispose();
        }
    }
}