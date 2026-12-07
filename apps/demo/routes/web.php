<?php

use App\Http\Controllers\LocaleController;
use App\Http\Controllers\PanelController;
use Illuminate\Support\Facades\Route;

Route::view('/', 'welcome');
Route::post('/locale', LocaleController::class)->name('locale');

Route::middleware('auth')->group(function (): void {
    Route::get('/admin/{path?}', [PanelController::class, 'inertia'])->where('path', '.*')->name('admin');
    Route::get('/spa/{path?}', [PanelController::class, 'spa'])->where('path', '.*')->name('spa');
});
