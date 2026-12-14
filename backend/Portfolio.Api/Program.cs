using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Portfolio.Api.Data;
using Portfolio.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// Controllers en Swagger.
// De MVC-antiforgeryfilters vereisen ook de ViewFeatures-services.
builder.Services.AddControllersWithViews(options =>
    options.Filters.Add(new AutoValidateAntiforgeryTokenAttribute()));
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-CSRF-TOKEN";
    options.Cookie.Name = "Portfolio.Csrf";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = builder.Environment.IsProduction()
        ? CookieSecurePolicy.Always : CookieSecurePolicy.SameAsRequest;
});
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
    .AddEntityFrameworkStores<PortfolioDbContext>()
    .AddDefaultTokenProviders();

// Instellingen voor de authenticatiecookie.
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "Portfolio.Auth";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.Cookie.SecurePolicy = builder.Environment.IsProduction()
        ? CookieSecurePolicy.Always : CookieSecurePolicy.SameAsRequest;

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

// De frontendproxy zet deze header zelf. Alleen inschakelen achter de
// afgeschermde proxy (Compose-netwerk of interne Azure-ingress).
if (app.Configuration.GetValue<bool>("Proxy:Enabled"))
{
    var forwarded = new ForwardedHeadersOptions
    {
        ForwardedHeaders = ForwardedHeaders.XForwardedProto,
        ForwardLimit = 1
    };
    forwarded.KnownProxies.Clear();
    forwarded.KnownIPNetworks.Clear();
    app.UseForwardedHeaders(forwarded);
}

// Eenmalige migratiemodus voor Compose of handmatige Azure-inrichting.
if (app.Configuration.GetValue<bool>("migrate"))
{
    using var scope = app.Services.CreateScope();
    await scope.ServiceProvider.GetRequiredService<PortfolioDbContext>()
        .Database.MigrateAsync();
    await RoleSeeder.SeedAsync(app.Services);
    return;
}


if (app.Environment.IsDevelopment()
    && app.Configuration.GetValue<bool>("ResetLocalPassword"))
{
    using var scope = app.Services.CreateScope();

    var userManager = scope.ServiceProvider
        .GetRequiredService<UserManager<IdentityUser>>();

    var email = app.Configuration["LocalReset:Email"]
        ?? throw new InvalidOperationException("E-mailadres ontbreekt.");

    var password = app.Configuration["LocalReset:Password"]
        ?? throw new InvalidOperationException("Nieuw wachtwoord ontbreekt.");

    var user = await userManager.FindByEmailAsync(email)
        ?? throw new InvalidOperationException("Gebruiker niet gevonden.");

    var token = await userManager.GeneratePasswordResetTokenAsync(user);
    var result = await userManager.ResetPasswordAsync(user, token, password);

    if (!result.Succeeded)
    {
        throw new InvalidOperationException(string.Join(
            "; ",
            result.Errors.Select(error => error.Description)
        ));
    }

    // Hef een eventuele blokkering door mislukte loginpogingen op.
    await userManager.SetLockoutEndDateAsync(user, null);
    await userManager.ResetAccessFailedCountAsync(user);

    Console.WriteLine("Het wachtwoord is opnieuw ingesteld.");
    return;
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

if (!app.Environment.IsEnvironment("Testing"))
{
    await RoleSeeder.SeedAsync(app.Services);
}
if (app.Environment.IsProduction()) app.UseHsts();

// Eerst bepalen wie de gebruiker is, daarna diens rechten controleren.
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/auth/csrf", (HttpContext context, IAntiforgery antiforgery) =>
{
    context.Response.Headers.CacheControl = "no-store";
    return Results.Ok(new { token = antiforgery.GetAndStoreTokens(context).RequestToken });
}).AllowAnonymous();
app.MapGet("/health", () => Results.Ok(new { status = "ok" }));
app.MapControllers();

app.Run();

public partial class Program
{
}
