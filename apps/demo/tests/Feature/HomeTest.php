<?php

use function Pest\Laravel\get;

it('renders the home page', function (): void {
    get('/')->assertOk()->assertSee('Mosaic demo');
});
