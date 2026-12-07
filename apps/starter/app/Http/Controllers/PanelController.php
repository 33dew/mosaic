<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Mosaic\Schema\SchemaBuilder;

class PanelController
{
    public function __invoke(Request $request, SchemaBuilder $schema): Response
    {
        return Inertia::render('panel', [
            'schema' => SchemaBuilder::toArray($schema->forRequest($request)),
        ]);
    }
}
