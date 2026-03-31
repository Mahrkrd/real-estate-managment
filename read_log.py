#!/usr/bin/env python
lines = open(r'c:\Users\4MB\Herd\real-estate-managment\storage\logs\laravel.log','r',encoding='utf-8',errors='replace').readlines()
for line in lines[-150:]:
    print(line.rstrip())
