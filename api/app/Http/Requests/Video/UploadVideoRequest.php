<?php

namespace App\Http\Requests\Video;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UploadVideoRequest extends FormRequest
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
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'video' => ['required', 'file', 'mimes:mp4', 'mimetypes:video/mp4', 'max:204800'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            // Frontend (React/mobile) should send selected precision from the map upload UI.
            'location_precision' => ['nullable', Rule::in(['exact', 'approximate', 'city'])],
            // Optional city-center coordinates can be sent from frontend geocoding for "city" precision uploads.
            'city_center_latitude' => ['nullable', 'numeric', 'between:-90,90', 'required_with:city_center_longitude'],
            'city_center_longitude' => ['nullable', 'numeric', 'between:-180,180', 'required_with:city_center_latitude'],
            'country' => ['required', 'string', 'max:120'],
            'city' => ['nullable', 'string', 'max:120'],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if (! $this->has('location_precision')) {
            $this->merge(['location_precision' => 'exact']);
        }
    }
}
