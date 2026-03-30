<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ListingType extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'category',
        'icon',
        'allowed_fields',
        'sort_order',
        'is_active',
        'is_subunit',
        'parent_type_slug',
    ];

    protected $casts = [
        'allowed_fields' => 'array',
        'is_active'      => 'boolean',
        'is_subunit'     => 'boolean',
        'sort_order'     => 'integer',
    ];

    public function listings()
    {
        return $this->hasMany(Listing::class);
    }

    /**
     * Scope to active types only, ordered by sort_order.
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true)->orderBy('sort_order')->orderBy('name');
    }
}
