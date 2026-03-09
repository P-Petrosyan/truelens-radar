<?php

namespace App\Repositories;

use App\Models\User;

class UserRepository
{
    public function create(array $attributes): User
    {
        return User::query()->create($attributes);
    }

    public function findByLogin(string $login): ?User
    {
        return User::query()
            ->where('username', $login)
            ->orWhere('email', $login)
            ->first();
    }

    public function usernameExists(string $username): bool
    {
        return User::query()->where('username', $username)->exists();
    }
}
