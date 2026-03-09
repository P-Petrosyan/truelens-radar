<?php

namespace App\Http\Requests\Map;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class MapViewportRequest extends FormRequest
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
            'min_lat' => ['required', 'numeric', 'between:-90,90'],
            'max_lat' => ['required', 'numeric', 'between:-90,90'],
            'min_lng' => ['required', 'numeric', 'between:-180,180'],
            'max_lng' => ['required', 'numeric', 'between:-180,180'],
            'category' => ['nullable', 'integer', 'exists:categories,id'],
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

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ((float) $this->input('min_lat') > (float) $this->input('max_lat')) {
                $validator->errors()->add('min_lat', 'min_lat cannot be greater than max_lat.');
            }

            if ((float) $this->input('min_lng') > (float) $this->input('max_lng')) {
                $validator->errors()->add('min_lng', 'min_lng cannot be greater than max_lng.');
            }
        });
    }
}
