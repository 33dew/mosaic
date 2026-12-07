<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>{{ config('app.name') }}</title>
        <style>
            body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: ui-sans-serif, system-ui, sans-serif; background: #fafafa; color: #18181b; }
            main { max-width: 32rem; padding: 2rem; }
            h1 { margin: 0 0 .5rem; font-size: 1.5rem; }
            p { margin: 0 0 1rem; color: #52525b; line-height: 1.5; }
            code { font-size: .875rem; }
            a { color: inherit; }
            @media (prefers-color-scheme: dark) { body { background: #09090b; color: #fafafa; } p { color: #a1a1aa; } }
        </style>
    </head>
    <body>
        <main>
            <h1>Mosaic demo</h1>
            <p>Example shop application with products, categories, tags, customers and orders.</p>
            <p><code>GET {{ url(config('mosaic.prefix').'/mosaic/schema') }}</code></p>
            <p><a href="{{ url('/admin') }}">Admin panel (Inertia)</a> · <a href="{{ url('/spa') }}">Admin panel (SPA)</a></p>
        </main>
    </body>
</html>
