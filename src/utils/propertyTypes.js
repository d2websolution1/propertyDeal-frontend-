// frontend/src/utils/propertyTypes.js
// Canonical alphabetically-sorted property types shared between Hero search bar and Sidebar filters.
export const PROPERTY_TYPE_OPTIONS = [
  { value: 'Building', label: 'Building / Floor' },
  { value: 'Commercial space', label: 'Commercial Space' },
  { value: 'Farm house', label: 'Farm house' },
  { value: 'Flat', label: 'Flat / Apartment' },
  { value: 'House/villa', label: 'House / Villa' },
  { value: 'office space', label: 'Office Space' },
  { value: 'Other', label: 'Other' },
  { value: 'Pg/hostel', label: 'PG / Hostel' },
  { value: 'Plot', label: 'Plot / Land' },
  { value: 'room', label: 'Room' },
  { value: 'Studio Apartment', label: 'Studio Apartment' },
].sort((a, b) => a.label.localeCompare(b.label));
