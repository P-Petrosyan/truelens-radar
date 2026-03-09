<?php

namespace App\Services;

use App\Models\User;
use App\Repositories\UserRepository;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthService
{
    public function __construct(private readonly UserRepository $users)
    {
    }

    /**
     * @return array{user:User,token:string}
     */
    public function register(array $attributes): array
    {
        $username = $attributes['username'] ?? $this->generateAnonymousUsername();

        $user = $this->users->create([
            'username' => $username,
            'email' => $attributes['email'] ?? null,
            'password' => $attributes['password'],
        ]);

        return [
            'user' => $user,
            'token' => $user->createToken('auth_token')->plainTextToken,
        ];
    }

    /**
     * @return array{user:User,token:string}
     */
    public function login(array $attributes): array
    {
        $user = $this->users->findByLogin($attributes['login']);

        if (! $user || ! Hash::check($attributes['password'], $user->password)) {
            throw ValidationException::withMessages([
                'login' => ['The provided credentials are incorrect.'],
            ]);
        }

        return [
            'user' => $user,
            'token' => $user->createToken('auth_token')->plainTextToken,
        ];
    }

    public function logout(User $user): void
    {
        $token = $user->currentAccessToken();

        if ($token) {
            $token->delete();

            return;
        }

        $user->tokens()->delete();
    }

    private function generateAnonymousUsername(): string
    {
        do {
            $username = 'Witness_'.random_int(10000, 99999);
        } while ($this->users->usernameExists($username));

        return $username;
    }
}
