<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Favorite extends Model
{
    protected $fillable = ['admin_id', 'listing_id'];

    public function admin()
    {
        return $this->belongsTo(Admin::class);
    }

    public function listing()
    {
        return $this->belongsTo(Listing::class);
    }
}
