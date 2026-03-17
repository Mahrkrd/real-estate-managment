<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BuildingSalesHistory extends Model
{
    use HasFactory;

    protected $table = 'building_sales_history';

    protected $fillable = [
        'building_id',
        'owner_name',
        'owner_phone',
        'sold_price',
        'sold_date'
    ];

    protected $casts = [
        'sold_price' => 'decimal:2',
        'sold_date' => 'date'
    ];

    public function building()
    {
        return $this->belongsTo(Building::class);
    }
}
