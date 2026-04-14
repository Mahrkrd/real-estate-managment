<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Http\Request;
use App\Services\ActivityLogger;
use App\Services\Managers\ContractManagerService;
use App\Services\Managers\ListingManagerService;
use App\Services\Managers\OwnerManagerService;
use App\Services\Managers\ProjectManagerService;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Register ActivityLogger as singleton (shared across all manager services)
        $this->app->singleton(ActivityLogger::class);

        // Register Manager Services (wrap existing services with logging)
        $this->app->singleton(ContractManagerService::class);
        $this->app->singleton(ListingManagerService::class);
        $this->app->singleton(OwnerManagerService::class);
        $this->app->singleton(ProjectManagerService::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // ── Rate Limiters ───────────────────────────────────────
        // Login: strict limit to prevent brute-force attacks
        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(5)->by($request->ip());
        });

        // Authenticated API: moderate limit per user
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(120)->by($request->user()?->id ?: $request->ip());
        });
    }
}
