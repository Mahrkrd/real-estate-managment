<?php
use App\Models\Admin;
foreach(Admin::all() as $a) {
    echo "ID: {$a->id} | Name: {$a->name} | Role: {$a->role}\n";
}
