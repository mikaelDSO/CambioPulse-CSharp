using System.Globalization;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHttpClient();
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});

var app = builder.Build();
app.UseCors();

var cache = new Dictionary<string, (DateTime ExpiresAt, QuoteResult Data)>();
var cacheLock = new object();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok", service = "CambioPulse-CSharp" }));

app.MapGet("/api/quote", async (string? pair, IHttpClientFactory httpClientFactory) =>
{
    var cleanPair = string.IsNullOrWhiteSpace(pair) ? "USD-BRL" : pair.Trim().ToUpperInvariant();
    var cacheKey = cleanPair.Replace("-", "");

    lock (cacheLock)
    {
        if (cache.TryGetValue(cacheKey, out var cached) && DateTime.UtcNow < cached.ExpiresAt)
        {
            return Results.Ok(cached.Data with { FromCache = true });
        }
    }

    var url = $"https://economia.awesomeapi.com.br/json/last/{Uri.EscapeDataString(cleanPair)}";
    var client = httpClientFactory.CreateClient();
    var response = await client.GetAsync(url);
    var body = await response.Content.ReadAsStringAsync();

    if (!response.IsSuccessStatusCode)
    {
        return Results.Json(
            new { error = "Falha ao consultar a AwesomeAPI.", pair = cleanPair, details = body },
            statusCode: (int)response.StatusCode
        );
    }

    using var doc = JsonDocument.Parse(body);
    if (!doc.RootElement.TryGetProperty(cacheKey, out var node))
    {
        return Results.NotFound(new { error = $"Par '{cleanPair}' não encontrado na resposta da API." });
    }

    var inv = CultureInfo.InvariantCulture;
    double.TryParse(node.GetProperty("bid").GetString(), NumberStyles.Any, inv, out var bid);
    double.TryParse(node.GetProperty("ask").GetString(), NumberStyles.Any, inv, out var ask);
    double.TryParse(node.GetProperty("pctChange").GetString(), NumberStyles.Any, inv, out var pctChange);

    var result = new QuoteResult(
        Pair: cleanPair,
        Name: node.GetProperty("name").GetString() ?? cleanPair,
        Bid: bid,
        Ask: ask,
        PctChange: pctChange,
        CreateDate: node.GetProperty("create_date").GetString() ?? "",
        FromCache: false
    );

    lock (cacheLock)
    {
        cache[cacheKey] = (DateTime.UtcNow.AddSeconds(60), result);
    }

    return Results.Ok(result);
});

app.MapGet("/api/convert", async (string? pair, double? amount, IHttpClientFactory httpClientFactory) =>
{
    var cleanPair = string.IsNullOrWhiteSpace(pair) ? "USD-BRL" : pair.Trim().ToUpperInvariant();
    var valor = amount ?? 100.0;
    if (valor <= 0)
        return Results.BadRequest(new { error = "O valor (amount) deve ser maior que zero." });

    var cacheKey = cleanPair.Replace("-", "");
    QuoteResult? quote = null;

    lock (cacheLock)
    {
        if (cache.TryGetValue(cacheKey, out var cached) && DateTime.UtcNow < cached.ExpiresAt)
            quote = cached.Data;
    }

    if (quote is null)
    {
        var url = $"https://economia.awesomeapi.com.br/json/last/{Uri.EscapeDataString(cleanPair)}";
        var client = httpClientFactory.CreateClient();
        var response = await client.GetAsync(url);
        var body = await response.Content.ReadAsStringAsync();

        if (!response.IsSuccessStatusCode)
            return Results.Json(new { error = "Erro na AwesomeAPI", details = body }, statusCode: (int)response.StatusCode);

        using var doc = JsonDocument.Parse(body);
        if (!doc.RootElement.TryGetProperty(cacheKey, out var node))
            return Results.NotFound(new { error = $"Par '{cleanPair}' não encontrado." });

        var inv = CultureInfo.InvariantCulture;
        double.TryParse(node.GetProperty("bid").GetString(), NumberStyles.Any, inv, out var bid);
        double.TryParse(node.GetProperty("ask").GetString(), NumberStyles.Any, inv, out var ask);
        double.TryParse(node.GetProperty("pctChange").GetString(), NumberStyles.Any, inv, out var pctChange);

        quote = new QuoteResult(
            Pair: cleanPair,
            Name: node.GetProperty("name").GetString() ?? cleanPair,
            Bid: bid,
            Ask: ask,
            PctChange: pctChange,
            CreateDate: node.GetProperty("create_date").GetString() ?? "",
            FromCache: false
        );

        lock (cacheLock)
        {
            cache[cacheKey] = (DateTime.UtcNow.AddSeconds(60), quote);
        }
    }

    var totalBid = Math.Round(valor * quote.Bid, 2);
    return Results.Ok(new
    {
        pair = quote.Pair,
        name = quote.Name,
        amount = valor,
        rate_bid = quote.Bid,
        converted_total = totalBid,
        updated_at = quote.CreateDate
    });
});

app.Run("http://localhost:5055");

record QuoteResult(
    string Pair,
    string Name,
    double Bid,
    double Ask,
    double PctChange,
    string CreateDate,
    bool FromCache
);
