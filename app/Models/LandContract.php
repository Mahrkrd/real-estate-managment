<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LandContract extends Model
{
    use HasFactory;

    protected $fillable = [
        'contract_id',
        'land_number',
        'block_number',
        'land_area',
        'land_type',
        'other_details'
    ];

    protected $casts = [
        'land_area' => 'decimal:2'
    ];

    public function contract()
    {
        return $this->belongsTo(Contract::class);
    }
}
