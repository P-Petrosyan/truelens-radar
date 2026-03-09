<?php

namespace App\Http\Requests\Map;

use Illuminate\Foundation\Http\FormRequest;

class CityVideosRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'city' => ['required', 'string', 'max:120'],
            'radius_km' => ['required', 'numeric', 'min:0.1', 'max:1000'],
            'lat' => ['nullable', 'numeric', 'between:-90,90', 'required_with:lng'],
            'lng' => ['nullable', 'numeric', 'between:-180,180', 'required_with:lat'],
            'all' => ['nullable', 'boolean'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:5000'],
            'zoom' => ['nullable', 'integer', 'min:1', 'max:22'],
            'include_cluster_key' => ['nullable', 'boolean'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $normalized = [];

        foreach (['all', 'include_cluster_key'] as $field) {
            if (! $this->has($field)) {
                continue;
            }

            $value = $this->input($field);

            if (is_string($value)) {
                $parsed = filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

                if ($parsed !== null) {
                    $normalized[$field] = $parsed;
                }
            }
        }

        if ($normalized !== []) {
            $this->merge($normalized);
        }
    }
}
