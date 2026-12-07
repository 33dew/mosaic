<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <script>
            try {
                const appearance = localStorage.getItem('mosaic-appearance');
                if (appearance === 'light' || appearance === 'dark') document.documentElement.dataset.theme = appearance;
            } catch {}
        </script>
        <title>{{ config('app.name') }} SPA</title>
        @viteReactRefresh
        @vite('resources/js/spa.tsx')
    </head>
    <body>
        <div id="app" data-api="{{ url(config('mosaic.prefix')) }}"></div>
    </body>
</html>
