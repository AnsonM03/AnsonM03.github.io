using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Portfolio.Api.Data;
using Portfolio.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// Controllers en Swagger.
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Databaseverbinding.
var connectionString = builder.Configuration
    .GetConnectionString("PortfolioDatabase")
    ?? throw new InvalidOperationException(
        "Connectionstring PortfolioDatabase ontbreekt."
    );

builder.Services.AddDbContext<PortfolioDbContext>(options =>
    options.UseSqlServer(connectionString)
);

// Identity met gebruikers, rollen en databaseopslag.
builder.Services
    .AddIdentity<IdentityUser, IdentityRole>(options =>
    {
        options.User.RequireUniqueEmail = true;
    })
    .AddEntityFrameworkStores<PortfolioDbContext>();

// Instellingen voor de authenticatiecookie.
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "Portfolio.Auth";
    options.Cookie.HttpOnly = true;

    // Geef bij geweigerde toegang een HTTP-statuscode terug.
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };

    options.Events.OnRedirectToAccessDenied = context =>
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
    };
});

// Alleen Editor of Admin mag inhoud beheren.
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("ManageContent", policy =>
    {
        policy.RequireAuthenticatedUser();
        policy.RequireRole("Editor", "Admin");
    });
});

// Eigen services.
builder.Services.AddScoped<ProjectService>();
builder.Services.AddScoped<BlogpostService>();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    await RoleSeeder.SeedAsync(app.Services);

    app.UseSwagger();
    app.UseSwaggerUI();
}

// Eerst bepalen wie de gebruiker is, daarna diens rechten controleren.
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

public partial class Program
{
}