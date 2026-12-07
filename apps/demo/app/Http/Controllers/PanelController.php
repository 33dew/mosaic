<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;
use Mosaic\Schema\SchemaBuilder;

class PanelController
{
    public function inertia(Request $request, SchemaBuilder $schema): Response
    {
        return Inertia::render('panel', [
            'schema' => SchemaBuilder::toArray($schema->forRequest($request)),
        ]);
    }

    public function spa(): View
    {
        return view('spa');
    }
}
