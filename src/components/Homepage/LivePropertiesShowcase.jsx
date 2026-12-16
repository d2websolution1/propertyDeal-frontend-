// frontend/src/components/Homepage/LivePropertiesShowcase.jsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { PROPERTY_TYPE_OPTIONS } from '../../utils/propertyTypes';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://propertydeal-backend-w3yk.onrender.com/api';

const DEFAULT_JAIPUR_AREAS = [
  'Agra Road',
  'Ajmer Road',
  'Banipark',
  'Civil Lines',
  'Diggi Road',
  'Gopalpura',
  'Jagatpura',
  'Jhotwara',
  'Mansarovar',
  'Vaishali Nagar',
  'Malviya Nagar',
  'Tonk Road',
  'C Scheme',
  'Raja Park',
  'Sanganer',
  'Pratap Nagar',
  'Kalwar Road',
  'Sirsi Road',
  'Sikar Road',
];

const DEFAULT_SUB_AREAS = [
  'Block A',
  'Block B',
  'Block C',
  'Phase 1',
  'Phase 2',
  'Extension',
  'Main Road',
  'Sector 62',
  'Dream City',
  'Green Meadows',
  'Royal Enclave',
  'Near Metro Station',
  'Airport Corridor',
  'Expressway Hub',
];

const formatPrice = (price, listingType) => {
  const num = Number(price);
  if (isNaN(num)) return `₹${price}`;

  if (listingType === 'rent') {
    return `₹${num.toLocaleString('en-IN')}/month`;
  }
  if (num >= 10000000) {
    return `₹${(num / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (num >= 100000) {
    return `₹${(num / 100000).toFixed(2).replace(/\.00$/, '')} Lakh`;
  }
  return `₹${num.toLocaleString('en-IN')}`;
};

const LivePropertiesShowcase = ({ initialFilter = 'all', title = 'Popular Properties Across India' }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const queryQ = searchParams.get('q') || '';
  const queryPropertyCategory = searchParams.get('propertyCategory') || '';
  const queryPropertyType = searchParams.get('propertyType') || '';
  const queryListingType = searchParams.get('listingType') || '';
  const queryPurpose = searchParams.get('purpose') || '';
  const queryCity = searchParams.get('city') || '';
  const queryArea = searchParams.get('area') || searchParams.get('locality') || '';

  const parsePurpose = (raw) => {
    if (!raw) return 'all';
    const lower = String(raw).toLowerCase().trim();
    if (lower.includes('rent') || lower.includes('lease')) return 'rent';
    if (lower.includes('sale') || lower.includes('buy')) return 'sale';
    if (lower === 'commercial') return 'commercial';
    if (lower === 'plots' || lower === 'plot') return 'plots';
    return lower;
  };

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [enquirySuccess, setEnquirySuccess] = useState(false);
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
  const [enquiryData, setEnquiryData] = useState({ name: '', phone: '', note: '' });
  const [favoriteIds, setFavoriteIds] = useState(new Set());

  // ── ADVANCED SEARCH FILTER STATES ──
  const [purpose, setPurpose] = useState(() =>
    parsePurpose(queryPurpose || queryListingType || (initialFilter !== 'all' ? initialFilter : ''))
  );
  const [city, setCity] = useState(queryCity || 'all');
  const [area, setArea] = useState(queryArea || '');
  const [subAreas, setSubAreas] = useState([]); // multiselect (Sub Area)
  const [townships, setTownships] = useState([]); // multiselect (Township - enabled after Sub Area)
  const [propertyType, setPropertyType] = useState(queryPropertyType || 'all');
  const [bhk, setBhk] = useState(searchParams.get('bhk') || 'all');
  const [furnishing, setFurnishing] = useState(searchParams.get('furnishing') || 'all');
  const [priceRange, setPriceRange] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  const [filterConfig, setFilterConfig] = useState({
    enableSubAreaFilter: true,
    enableTownshipFilter: true,
    enableBhkFilter: true,
    enableFurnishingFilter: true,
    sortAlphabetically: true,
    bhkOptions: ['1 BHK', '2 BHK', '3 BHK', '4 BHK', '4+ BHK'],
    furnishingOptions: ['Furnished', 'Non-furnished', 'Semi-furnished'],
  });

  const sortAlpha = (arr = []) =>
    [...new Set(arr.map((s) => String(s).trim()).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
    );

  // Dynamic synchronization with URL search parameters & route initialFilter
  useEffect(() => {
    const qp = searchParams.get('purpose') || searchParams.get('listingType');
    if (qp) {
      setPurpose(parsePurpose(qp));
    } else if (initialFilter && initialFilter !== 'all') {
      setPurpose(parsePurpose(initialFilter));
    } else if (!qp && initialFilter === 'all') {
      setPurpose('all');
    }

    const qc = searchParams.get('city');
    if (qc) setCity(qc);

    const qa = searchParams.get('area') || searchParams.get('locality');
    if (qa) setArea(qa);

    const qpt = searchParams.get('propertyType');
    if (qpt) setPropertyType(qpt);

    const qbhk = searchParams.get('bhk');
    if (qbhk) setBhk(qbhk);

    const minP = searchParams.get('minPrice');
    const maxP = searchParams.get('maxPrice');
    if (minP || maxP) {
      setPriceRange(`${minP || ''}-${maxP || ''}`);
    }
  }, [location.pathname, location.search, searchParams, initialFilter]);

  // Smooth scroll into view when hash specifies live-properties
  useEffect(() => {
    if (location.hash === '#live-properties' || location.hash === '#properties-showcase') {
      const timer = setTimeout(() => {
        const el = document.getElementById('live-properties') || document.getElementById('properties-showcase');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 180);
      return () => clearTimeout(timer);
    }
  }, [location.hash, location.pathname, location.search]);

  // Dropdown Open & Search States
  const [areaDropdownOpen, setAreaDropdownOpen] = useState(false);
  const [areaSearchTerm, setAreaSearchTerm] = useState('');
  const [subAreaDropdownOpen, setSubAreaDropdownOpen] = useState(false);
  const [subAreaSearchTerm, setSubAreaSearchTerm] = useState('');
  const [townshipDropdownOpen, setTownshipDropdownOpen] = useState(false);
  const [townshipSearchTerm, setTownshipSearchTerm] = useState('');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const areaDropdownRef = useRef(null);
  const subAreaDropdownRef = useRef(null);
  const townshipDropdownRef = useRef(null);

  // Dynamic Locations & Admin Filter Config from Backend
  const [locationsData, setLocationsData] = useState([]);
  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/locations`)
      .then((res) => {
        if (Array.isArray(res.data?.locations)) {
          setLocationsData(res.data.locations);
        }
      })
      .catch(() => {});

    axios
      .get(`${API_BASE_URL}/filters`)
      .then((res) => {
        if (res.data?.config) {
          setFilterConfig(res.data.config);
        }
      })
      .catch(() => {});
  }, []);

  const availableCities = useMemo(() => {
    const adminCities = locationsData.map((l) => l.city).filter(Boolean);
    return filterConfig.sortAlphabetically !== false ? sortAlpha(adminCities) : Array.from(new Set(adminCities));
  }, [locationsData, filterConfig.sortAlphabetically]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (areaDropdownRef.current && !areaDropdownRef.current.contains(e.target)) {
        setAreaDropdownOpen(false);
      }
      if (subAreaDropdownRef.current && !subAreaDropdownRef.current.contains(e.target)) {
        setSubAreaDropdownOpen(false);
      }
      if (townshipDropdownRef.current && !townshipDropdownRef.current.contains(e.target)) {
        setTownshipDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const isCitySelected = Boolean(city && city !== 'all');
  const isAreaSelected = isCitySelected && Boolean(area && area !== 'all');
  const isSubAreaSelected = isAreaSelected && subAreas.length > 0;

  // Compute available areas for selected city strictly from Admin Areas (never polluted by Sub Areas / Townships)
  const availableAreas = useMemo(() => {
    if (!isCitySelected) return [];

    const matched = locationsData.find(
      (l) => l.city.toLowerCase().trim() === city.toLowerCase().trim()
    );
    const subAreaLowerSet = new Set(
      (Array.isArray(matched?.subAreas) ? matched.subAreas : []).map((s) => String(s).toLowerCase().trim())
    );
    const townshipLowerSet = new Set(
      (Array.isArray(matched?.townships) ? matched.townships : []).map((t) => String(t).toLowerCase().trim())
    );

    const setOfAreas = new Set();
    if (matched && Array.isArray(matched.areas) && matched.areas.length > 0) {
      matched.areas.forEach((a) => {
        const clean = String(a).trim();
        if (clean) setOfAreas.add(clean);
      });
    } else {
      properties.forEach((p) => {
        if (p.city && p.city.toLowerCase().trim() === city.toLowerCase().trim()) {
          if (p.locality) setOfAreas.add(p.locality);
          if (Array.isArray(p.areas)) p.areas.forEach((a) => setOfAreas.add(a));
        }
      });
    }

    const filteredAreas = Array.from(setOfAreas).filter((a) => {
      const low = String(a).toLowerCase().trim();
      return !subAreaLowerSet.has(low) && !townshipLowerSet.has(low);
    });

    const list = filteredAreas.length > 0
      ? filteredAreas
      : (matched?.areas?.length > 0
        ? matched.areas
        : (city.toLowerCase() === 'jaipur'
          ? DEFAULT_JAIPUR_AREAS
          : ['Central Area', 'Main Market', 'Civil Lines', 'Model Town', 'Industrial Area', 'Green Park']));
    return filterConfig.sortAlphabetically !== false ? sortAlpha(list) : list;
  }, [locationsData, city, properties, isCitySelected, filterConfig.sortAlphabetically]);

  // Filtered areas inside dropdown search box
  const filteredAreasList = useMemo(() => {
    if (!areaSearchTerm.trim()) return availableAreas;
    return availableAreas.filter((a) =>
      a.toLowerCase().includes(areaSearchTerm.toLowerCase().trim())
    );
  }, [availableAreas, areaSearchTerm]);

  // Compute available SUB AREAS (Enabled ONLY after Area is selected, filtered by Admin areaSubAreas mapping if available, Sorted A -> Z)
  const availableSubAreas = useMemo(() => {
    if (!isAreaSelected) return [];

    const matched = locationsData.find(
      (l) => l.city.toLowerCase().trim() === city.toLowerCase().trim()
    );
    const extracted = new Set();
    const mapping = matched?.areaSubAreas && typeof matched.areaSubAreas === 'object'
      ? matched.areaSubAreas
      : {};

    const mappedForArea = Array.isArray(mapping[area]) ? mapping[area] : null;
    if (mappedForArea && mappedForArea.length > 0) {
      mappedForArea.forEach((sa) => extracted.add(sa));
    } else if (matched && Array.isArray(matched.subAreas) && matched.subAreas.length > 0) {
      matched.subAreas.forEach((sa) => extracted.add(sa));
    } else {
      properties.forEach((p) => {
        if (p.city && p.city.toLowerCase().trim() === city.toLowerCase().trim()) {
          if (Array.isArray(p.subAreas)) {
            p.subAreas.forEach((sa) => extracted.add(sa));
          }
        }
      });
    }

    const list = extracted.size > 0 ? Array.from(extracted) : DEFAULT_SUB_AREAS;
    return filterConfig.sortAlphabetically !== false ? sortAlpha(list) : list;
  }, [locationsData, city, area, properties, isAreaSelected, filterConfig.sortAlphabetically]);

  const filteredSubAreasList = useMemo(() => {
    if (!subAreaSearchTerm.trim()) return availableSubAreas;
    return availableSubAreas.filter((s) =>
      s.toLowerCase().includes(subAreaSearchTerm.toLowerCase().trim())
    );
  }, [availableSubAreas, subAreaSearchTerm]);

  // Compute available TOWNSHIPS (Enabled ONLY after Sub Area is selected, Sorted A -> Z)
  const availableTownships = useMemo(() => {
    if (!isSubAreaSelected) return [];

    const matched = locationsData.find(
      (l) => l.city.toLowerCase().trim() === city.toLowerCase().trim()
    );
    const extracted = new Set();
    const mapping = matched?.subAreaTownships && typeof matched.subAreaTownships === 'object'
      ? matched.subAreaTownships
      : {};

    let hasExplicitMappingForSelected = false;
    subAreas.forEach((sa) => {
      if (Array.isArray(mapping[sa]) && mapping[sa].length > 0) {
        hasExplicitMappingForSelected = true;
        mapping[sa].forEach((t) => extracted.add(t));
      }
    });

    if (!hasExplicitMappingForSelected && matched && Array.isArray(matched.townships) && matched.townships.length > 0) {
      matched.townships.forEach((t) => extracted.add(t));
    } else if (!hasExplicitMappingForSelected) {
      properties.forEach((p) => {
        if (p.city && p.city.toLowerCase().trim() === city.toLowerCase().trim() && p.projectName) {
          extracted.add(p.projectName);
        }
      });
    }

    const list = Array.from(extracted);
    return filterConfig.sortAlphabetically !== false ? sortAlpha(list) : list;
  }, [locationsData, city, subAreas, properties, isSubAreaSelected, filterConfig.sortAlphabetically]);

  const filteredTownshipsList = useMemo(() => {
    if (!townshipSearchTerm.trim()) return availableTownships;
    return availableTownships.filter((t) =>
      t.toLowerCase().includes(townshipSearchTerm.toLowerCase().trim())
    );
  }, [availableTownships, townshipSearchTerm]);

  // Load user favorites if logged in
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios
        .get(`${API_BASE_URL}/users/favorites`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((res) => {
          if (res.data?.success && Array.isArray(res.data.favorites)) {
            const ids = res.data.favorites.map((f) => String(f.id || f._id));
            setFavoriteIds(new Set(ids));
          }
        })
        .catch(() => {});
    }
  }, []);

  const handleToggleFavorite = async (e, propId) => {
    e.preventDefault();
    e.stopPropagation();
    const token = localStorage.getItem('token');
    if (!token) {
      alert('Please log in to save properties to your Favorites.');
      return;
    }

    try {
      const res = await axios.post(
        `${API_BASE_URL}/users/favorites/${propId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.success) {
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          const strId = String(propId);
          if (next.has(strId)) next.delete(strId);
          else next.add(strId);
          return next;
        });
      }
    } catch (err) {
      console.error('Error toggling favorite:', err);
    }
  };

  // Fetch properties from backend
  const fetchProperties = async () => {
    try {
      setLoading(true);
      let url = `${API_BASE_URL}/properties?limit=30`;

      // Purpose
      if (purpose && purpose !== 'all') {
        if (purpose === 'commercial') {
          url += '&propertyCategory=Commercial';
        } else if (purpose === 'plots') {
          url += '&propertyType=Plot';
        } else {
          url += `&purpose=${encodeURIComponent(purpose)}`;
        }
      }

      if (queryPropertyCategory && queryPropertyCategory !== 'all' && purpose !== 'commercial') {
        url += `&propertyCategory=${encodeURIComponent(queryPropertyCategory)}`;
      }

      // City Dropdown
      if (city && city !== 'all') {
        url += `&city=${encodeURIComponent(city)}`;
      }

      // Area / Locality Dropdown
      if (area && area !== 'all') {
        url += `&area=${encodeURIComponent(area)}`;
      }

      // Sub Area Multiselect
      if (subAreas.length > 0) {
        url += `&subArea=${encodeURIComponent(subAreas.join(','))}`;
      }

      // Township Multiselect (Enabled after Sub Area)
      if (townships.length > 0) {
        url += `&township=${encodeURIComponent(townships.join(','))}`;
      }

      // Property Type
      if (propertyType && propertyType !== 'all') {
        url += `&propertyType=${encodeURIComponent(propertyType)}`;
      }

      // BHK Filter
      if (bhk && bhk !== 'all') {
        url += `&bhk=${encodeURIComponent(bhk)}`;
      }

      // Furnishing Filter
      if (furnishing && furnishing !== 'all') {
        url += `&furnishing=${encodeURIComponent(furnishing)}`;
      }

      // Budget Range
      if (priceRange !== 'all') {
        const parts = priceRange.split('-');
        if (parts[0]) url += `&minPrice=${parts[0]}`;
        if (parts[1]) url += `&maxPrice=${parts[1]}`;
      }

      if (queryQ) url += `&q=${encodeURIComponent(queryQ)}`;

      const res = await axios.get(url);
      if (res.data?.success && res.data?.properties) {
        setProperties(res.data.properties);
      }
    } catch (err) {
      console.error('Error fetching live properties:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
  }, [purpose, city, area, subAreas, townships, propertyType, bhk, furnishing, priceRange, queryQ, queryPropertyCategory]);

  const handleResetFilters = () => {
    setPurpose('all');
    setCity('all');
    setArea('');
    setSubAreas([]);
    setTownships([]);
    setPropertyType('all');
    setBhk('all');
    setFurnishing('all');
    setPriceRange('all');
    setAreaSearchTerm('');
    setSubAreaSearchTerm('');
    setTownshipSearchTerm('');
    navigate(location.pathname);
  };

  // Select / clear Area cleanly (resets dependent Sub Area and Township filters when area changes)
  const handleSelectArea = (nextArea) => {
    if (nextArea !== area) {
      setSubAreas([]);
      setTownships([]);
      setSubAreaDropdownOpen(false);
      setTownshipDropdownOpen(false);
    }
    setArea(nextArea);
    setAreaDropdownOpen(false);
  };

  // Toggle Sub Area selection for Multiselect (clears townships if all sub areas removed)
  const handleToggleSubArea = (item) => {
    setSubAreas((prev) => {
      const next = prev.includes(item) ? prev.filter((s) => s !== item) : [...prev, item];
      if (next.length === 0) {
        setTownships([]);
        setTownshipDropdownOpen(false);
      }
      return next;
    });
  };

  // Toggle Township selection for Multiselect
  const handleToggleTownship = (item) => {
    setTownships((prev) =>
      prev.includes(item) ? prev.filter((t) => t !== item) : [...prev, item]
    );
  };

  // Sorted properties
  const displayedProperties = useMemo(() => {
    const list = [...properties];
    if (sortBy === 'price-asc') {
      list.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (sortBy === 'featured') {
      list.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
    }
    return list;
  }, [properties, sortBy]);

  // Handle Contact button click on property card
  const handleContactClick = (prop) => {
    const targetPhone = prop.contactPhone || prop.ownerPhone || prop.phone || '9509505892';
    const cleanPhone = String(targetPhone).replace(/[^\d+]/g, '');

    const savedPhone = user?.phone || localStorage.getItem('user_contact_phone');
    const savedName = user?.name || user?.firstName || localStorage.getItem('user_contact_name');

    if (savedPhone) {
      // Background submit enquiry lead & directly dial
      axios.post(`${API_BASE_URL}/enquiries`, {
        userName: savedName || 'Interested Buyer',
        userPhone: savedPhone,
        message: 'Direct phone contact initiated from homepage.',
        propertyId: prop._id || prop.id,
        propertyTitle: prop.title || 'Property',
        propertyLocation: prop.locality || prop.city || '',
      }).catch(() => {});
      window.location.href = `tel:${cleanPhone}`;
    } else {
      setSelectedProperty(prop);
      setEnquiryData((prev) => ({
        ...prev,
        name: user?.name || user?.firstName || prev.name || '',
      }));
    }
  };

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    const targetPhone = selectedProperty?.contactPhone || selectedProperty?.ownerPhone || selectedProperty?.phone || '9509505892';
    const cleanPhone = String(targetPhone).replace(/[^\d+]/g, '');

    try {
      setSubmittingEnquiry(true);
      await axios.post(`${API_BASE_URL}/enquiries`, {
        userName: enquiryData.name,
        userPhone: enquiryData.phone,
        message: enquiryData.note || 'Interested in scheduling a site visit or callback.',
        propertyId: selectedProperty?._id || selectedProperty?.id,
        propertyTitle: selectedProperty?.title || 'Property',
        propertyLocation: selectedProperty?.locality || selectedProperty?.city || '',
      });
      if (enquiryData.phone) {
        localStorage.setItem('user_contact_phone', enquiryData.phone);
      }
      if (enquiryData.name) {
        localStorage.setItem('user_contact_name', enquiryData.name);
      }
      setEnquirySuccess(true);
      // Auto dial the property phone number immediately
      setTimeout(() => {
        window.location.href = `tel:${cleanPhone}`;
      }, 400);
      setTimeout(() => {
        setSelectedProperty(null);
        setEnquirySuccess(false);
        setEnquiryData({ name: '', phone: '', note: '' });
      }, 2000);
    } catch (err) {
      console.error('Failed to submit enquiry:', err);
      setTimeout(() => {
        window.location.href = `tel:${cleanPhone}`;
      }, 400);
      setEnquirySuccess(true);
      setTimeout(() => {
        setSelectedProperty(null);
        setEnquirySuccess(false);
        setEnquiryData({ name: '', phone: '', note: '' });
      }, 2000);
    } finally {
      setSubmittingEnquiry(false);
    }
  };

  const activeFiltersCount =
    (purpose !== 'all' ? 1 : 0) +
    (city && city !== 'all' ? 1 : 0) +
    (area ? 1 : 0) +
    subAreas.length +
    townships.length +
    (propertyType !== 'all' ? 1 : 0) +
    (bhk !== 'all' ? 1 : 0) +
    (furnishing !== 'all' ? 1 : 0) +
    (priceRange !== 'all' ? 1 : 0);

  return (
    <section id="live-properties" data-section="properties-showcase" className="py-10 bg-[#f8fafc] border-t border-[#e2e8f0]">
      <div id="properties-showcase" className="max-w-[1360px] mx-auto px-4 sm:px-6">
        {/* Breadcrumbs & Header + Properly Aligned Mobile Filter Button */}
        <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#64748B] mb-1 font-semibold">
              <Link to="/" className="hover:text-[#D62839]">Home</Link>
              <span>/</span>
              <span className="text-[#142D4E]">Properties</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#142D4E] tracking-tight">
              {title}
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5 font-medium">
              Verified real estate listings with direct owner/builder connect & transparent pricing.
            </p>
          </div>

          {/* Mobile Filter / Advanced Search Toggle Button */}
          <div className="w-full md:w-auto lg:hidden">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
              className="w-full md:w-auto py-2.5 px-4 rounded-xl bg-[#142D4E] hover:bg-[#1d3b66] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <span>🔍 {mobileFilterOpen ? 'Hide Filters' : 'Filters / Advanced Search'}</span>
              {activeFiltersCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-[#D62839] text-white text-[10px] font-black flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ── MAIN 2-COLUMN LAYOUT (LEFT SIDEBAR FILTERS + RIGHT PROPERTIES SHOWCASE) ── */}
        <div className="flex flex-col lg:flex-row items-start gap-7">
          {/* ══════════════════════════════════════════════════════════════
              LEFT SIDEBAR: ADVANCED SEARCH
             ══════════════════════════════════════════════════════════════ */}
          <aside
            className={`w-full lg:w-80 flex-shrink-0 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5 space-y-4 ${
              mobileFilterOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-base text-[#D62839]">🔍</span>
                <h3 className="font-black text-sm text-[#142D4E] uppercase tracking-wide">
                  Advanced Search
                </h3>
              </div>

              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-[11px] font-bold text-[#D62839] hover:underline cursor-pointer flex items-center gap-1"
                >
                  <span>Reset ({activeFiltersCount})</span>
                </button>
              )}
            </div>

            {/* Vertical Sidebar Filter Stack (Sequence: Purpose -> City -> Area -> Sub Area -> Township -> Type -> BHK -> Furnishing -> Budget) */}
            <div className="space-y-4">
            {/* 1. Buy / Rent Dropdown (For Sale and For Rent only) */}
            <div>
              <label className="block text-xs font-black text-[#142D4E] uppercase tracking-wider mb-1.5">
                Buy / Rent
              </label>
              <div className="relative">
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs sm:text-sm text-[#142D4E] font-bold outline-none focus:border-[#D62839] focus:bg-white focus:ring-2 focus:ring-red-100 appearance-none cursor-pointer transition-all"
                >
                  <option value="all">All Purposes</option>
                  <option value="rent">For Rent / Lease</option>
                  <option value="sale">For Sale (Buy)</option>
                </select>
                <span className="absolute right-3.5 top-3.5 text-xs text-slate-400 pointer-events-none">
                  ▼
                </span>
              </div>
            </div>

            {/* 2. City - Dropdown */}
            <div>
              <label className="block text-xs font-black text-[#142D4E] uppercase tracking-wider mb-1.5">
                Filter by City
              </label>
              <div className="relative">
                <select
                  value={city}
                  onChange={(e) => {
                    const newCity = e.target.value;
                    setCity(newCity);
                    setArea('');
                    setSubAreas([]);
                    setTownships([]);
                    setAreaDropdownOpen(false);
                    setSubAreaDropdownOpen(false);
                    setTownshipDropdownOpen(false);
                  }}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs sm:text-sm text-[#142D4E] font-bold outline-none focus:border-[#D62839] focus:bg-white focus:ring-2 focus:ring-red-100 appearance-none cursor-pointer transition-all"
                >
                  <option value="all">All Cities (All India)</option>
                  {availableCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <span className="absolute right-3.5 top-3.5 text-xs text-slate-400 pointer-events-none">
                  ▼
                </span>
              </div>
            </div>

            {/* 3. Area / Locality */}
            <div className="relative" ref={areaDropdownRef}>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-black text-[#142D4E] uppercase tracking-wider">
                  Filter by Area
                </label>
                {area && (
                  <button
                    type="button"
                    onClick={() => handleSelectArea('')}
                    className="text-[11px] font-bold text-rose-600 hover:underline"
                  >
                    Clear Area
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={!isCitySelected}
                onClick={() => {
                  if (isCitySelected) setAreaDropdownOpen(!areaDropdownOpen);
                }}
                className={`w-full px-4 py-3 rounded-xl border text-xs sm:text-sm text-left font-bold flex items-center justify-between transition-all ${
                  !isCitySelected
                    ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'border-slate-200 bg-slate-50/70 text-[#142D4E] cursor-pointer focus:outline-none focus:border-[#D62839] focus:bg-white focus:ring-2 focus:ring-red-100'
                }`}
              >
                <span className="truncate">
                  {!isCitySelected ? 'Select a city first' : area || `Select Area in ${city}`}
                </span>
                <span className="text-xs text-slate-400">
                  {areaDropdownOpen ? '▲' : '▼'}
                </span>
              </button>

              {areaDropdownOpen && isCitySelected && (
                <div className="absolute top-full left-0 right-0 z-50 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-2xl p-2.5 space-y-2 max-h-64 flex flex-col animate-hw-fade">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Type to filter area..."
                      value={areaSearchTerm}
                      onChange={(e) => setAreaSearchTerm(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-[#D62839] focus:bg-white"
                      autoFocus
                    />
                    {areaSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setAreaSearchTerm('')}
                        className="absolute right-2.5 top-2 text-xs text-slate-400"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div className="overflow-y-auto max-h-48 space-y-0.5 divide-y divide-slate-50 pr-1">
                    <button
                      type="button"
                      onClick={() => handleSelectArea('')}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between ${
                        !area ? 'bg-[#fff1f2] text-[#D62839]' : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span>{city && city !== 'all' ? `All Areas in ${city}` : 'All Areas (All India)'}</span>
                      {!area && <span className="text-[#D62839]">✓</span>}
                    </button>

                    {filteredAreasList.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => handleSelectArea(a)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between ${
                          area === a
                            ? 'bg-[#fff1f2] text-[#D62839] font-bold'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span>{a}</span>
                        {area === a && <span className="text-[#D62839] font-bold">✓</span>}
                      </button>
                    ))}
                    {filteredAreasList.length === 0 && (
                      <p className="text-center text-xs text-slate-400 py-3">No matching areas</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 4. Sub Area (Enabled ONLY after Area is selected, Admin-controlled) */}
            {filterConfig.enableSubAreaFilter !== false && (
              <div className="relative" ref={subAreaDropdownRef}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-black text-[#142D4E] uppercase tracking-wider">
                    Sub Area <span className="text-[11px] text-[#D62839] font-bold">(Multiselect)</span>
                  </label>
                  {subAreas.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSubAreas([]);
                        setTownships([]);
                        setTownshipDropdownOpen(false);
                      }}
                      className="text-[11px] font-bold text-rose-600 hover:underline"
                    >
                      Clear ({subAreas.length})
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!isAreaSelected}
                  onClick={() => {
                    if (isAreaSelected) setSubAreaDropdownOpen(!subAreaDropdownOpen);
                  }}
                  className={`w-full px-4 py-3 rounded-xl border text-xs sm:text-sm text-left font-bold flex items-center justify-between transition-all ${
                    !isAreaSelected
                      ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                      : 'border-slate-200 bg-slate-50/70 text-[#142D4E] cursor-pointer focus:outline-none focus:border-[#D62839] focus:bg-white focus:ring-2 focus:ring-red-100'
                  }`}
                >
                  <span className="truncate">
                    {!isCitySelected
                      ? 'Select a city first'
                      : !isAreaSelected
                      ? 'Select an area first'
                      : subAreas.length === 0
                      ? `Select Sub Areas in ${area}...`
                      : `${subAreas.length} Sub Area${subAreas.length > 1 ? 's' : ''} Selected`}
                  </span>
                  <span className="text-xs text-slate-400">
                    {subAreaDropdownOpen ? '▲' : '▼'}
                  </span>
                </button>

                {subAreas.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {subAreas.map((sa) => (
                      <span
                        key={sa}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#fff1f2] text-[#D62839] text-xs font-bold border border-rose-200"
                      >
                        <span>{sa}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleSubArea(sa)}
                          className="hover:text-black cursor-pointer text-xs"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {subAreaDropdownOpen && isAreaSelected && (
                  <div className="absolute top-full left-0 right-0 z-50 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-2xl p-2.5 space-y-2 max-h-64 flex flex-col animate-hw-fade">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Search sub area..."
                        value={subAreaSearchTerm}
                        onChange={(e) => setSubAreaSearchTerm(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-[#D62839] focus:bg-white"
                        autoFocus
                      />
                      {subAreaSearchTerm && (
                        <button
                          type="button"
                          onClick={() => setSubAreaSearchTerm('')}
                          className="absolute right-2.5 top-2 text-xs text-slate-400"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    <div className="overflow-y-auto max-h-48 space-y-1 pr-1">
                      {filteredSubAreasList.map((sa) => {
                        const checked = subAreas.includes(sa);
                        return (
                          <label
                            key={sa}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs cursor-pointer select-none transition-colors ${
                              checked ? 'bg-[#fff1f2] text-[#D62839] font-bold' : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleSubArea(sa)}
                              className="w-4 h-4 rounded text-[#D62839] accent-[#D62839]"
                            />
                            <span className="flex-1 truncate">{sa}</span>
                          </label>
                        );
                      })}
                      {filteredSubAreasList.length === 0 && (
                        <p className="text-center text-xs text-slate-400 py-3">No matching sub areas</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 5. Township (Enabled ONLY after Sub Area is selected, Admin-controlled) */}
            {filterConfig.enableTownshipFilter !== false && (
              <div className="relative" ref={townshipDropdownRef}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-black text-[#142D4E] uppercase tracking-wider">
                    Township <span className="text-[11px] text-[#D62839] font-bold">(Multiselect)</span>
                  </label>
                  {townships.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTownships([])}
                      className="text-[11px] font-bold text-rose-600 hover:underline"
                    >
                      Clear ({townships.length})
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!isSubAreaSelected}
                  onClick={() => {
                    if (isSubAreaSelected) setTownshipDropdownOpen(!townshipDropdownOpen);
                  }}
                  className={`w-full px-4 py-3 rounded-xl border text-xs sm:text-sm text-left font-bold flex items-center justify-between transition-all ${
                    !isSubAreaSelected
                      ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                      : 'border-slate-200 bg-slate-50/70 text-[#142D4E] cursor-pointer focus:outline-none focus:border-[#D62839] focus:bg-white focus:ring-2 focus:ring-red-100'
                  }`}
                >
                  <span className="truncate">
                    {!isCitySelected
                      ? 'Select a city first'
                      : !isAreaSelected
                      ? 'Select an area first'
                      : !isSubAreaSelected
                      ? 'Select a sub area first'
                      : townships.length === 0
                      ? `Select Townships in ${city}...`
                      : `${townships.length} Township${townships.length > 1 ? 's' : ''} Selected`}
                  </span>
                  <span className="text-xs text-slate-400">
                    {townshipDropdownOpen ? '▲' : '▼'}
                  </span>
                </button>

                {townships.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {townships.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200"
                      >
                        <span>{t}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleTownship(t)}
                          className="hover:text-black cursor-pointer text-xs"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {townshipDropdownOpen && isSubAreaSelected && (
                  <div className="absolute top-full left-0 right-0 z-50 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-2xl p-2.5 space-y-2 max-h-64 flex flex-col animate-hw-fade">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Search township / project..."
                        value={townshipSearchTerm}
                        onChange={(e) => setTownshipSearchTerm(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-[#D62839] focus:bg-white"
                        autoFocus
                      />
                      {townshipSearchTerm && (
                        <button
                          type="button"
                          onClick={() => setTownshipSearchTerm('')}
                          className="absolute right-2.5 top-2 text-xs text-slate-400"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    <div className="overflow-y-auto max-h-48 space-y-1 pr-1">
                      {filteredTownshipsList.map((t) => {
                        const checked = townships.includes(t);
                        return (
                          <label
                            key={t}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs cursor-pointer select-none transition-colors ${
                              checked ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleTownship(t)}
                              className="w-4 h-4 rounded text-blue-600 accent-blue-600"
                            />
                            <span className="flex-1 truncate">{t}</span>
                          </label>
                        );
                      })}
                      {filteredTownshipsList.length === 0 && (
                        <p className="text-center text-xs text-slate-400 py-3">No matching townships</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 6. Property Category / Type (Sorted A -> Z) */}
            <div>
              <label className="block text-xs font-black text-[#142D4E] uppercase tracking-wider mb-1.5">
                Property Category / Type
              </label>
              <div className="relative">
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs sm:text-sm text-[#142D4E] font-bold outline-none focus:border-[#D62839] focus:bg-white focus:ring-2 focus:ring-red-100 appearance-none cursor-pointer transition-all"
                >
                  <option value="all">All Property Types</option>
                  {PROPERTY_TYPE_OPTIONS.map((pt) => (
                    <option key={pt.value} value={pt.value}>{pt.label}</option>
                  ))}
                </select>
                <span className="absolute right-3.5 top-3.5 text-xs text-slate-400 pointer-events-none">
                  ▼
                </span>
              </div>
            </div>

            {/* 7. BHK Filter (2 BHK, 3 BHK, etc. - Admin Controlled & Sorted A -> Z) */}
            {filterConfig.enableBhkFilter !== false && (
              <div>
                <label className="block text-xs font-black text-[#142D4E] uppercase tracking-wider mb-1.5">
                  BHK / Bedrooms
                </label>
                <div className="relative">
                  <select
                    value={bhk}
                    onChange={(e) => setBhk(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs sm:text-sm text-[#142D4E] font-bold outline-none focus:border-[#D62839] focus:bg-white focus:ring-2 focus:ring-red-100 appearance-none cursor-pointer transition-all"
                  >
                    <option value="all">All BHK</option>
                    {(filterConfig.sortAlphabetically !== false
                      ? sortAlpha(filterConfig.bhkOptions || ['1 BHK', '2 BHK', '3 BHK', '4 BHK', '4+ BHK'])
                      : (filterConfig.bhkOptions || ['1 BHK', '2 BHK', '3 BHK', '4 BHK', '4+ BHK'])
                    ).map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <span className="absolute right-3.5 top-3.5 text-xs text-slate-400 pointer-events-none">
                    ▼
                  </span>
                </div>
              </div>
            )}

            {/* 8. Furnishing Filter (Furnished, Non-furnished, Semi-furnished - Admin Controlled & Sorted A -> Z) */}
            {filterConfig.enableFurnishingFilter !== false && (
              <div>
                <label className="block text-xs font-black text-[#142D4E] uppercase tracking-wider mb-1.5">
                  Furnishing Status
                </label>
                <div className="relative">
                  <select
                    value={furnishing}
                    onChange={(e) => setFurnishing(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs sm:text-sm text-[#142D4E] font-bold outline-none focus:border-[#D62839] focus:bg-white focus:ring-2 focus:ring-red-100 appearance-none cursor-pointer transition-all"
                  >
                    <option value="all">All Furnishing</option>
                    {(filterConfig.sortAlphabetically !== false
                      ? sortAlpha(filterConfig.furnishingOptions || ['Furnished', 'Non-furnished', 'Semi-furnished'])
                      : (filterConfig.furnishingOptions || ['Furnished', 'Non-furnished', 'Semi-furnished'])
                    ).map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                  <span className="absolute right-3.5 top-3.5 text-xs text-slate-400 pointer-events-none">
                    ▼
                  </span>
                </div>
              </div>
            )}

            {/* 9. Budget / Price Range */}
            <div>
              <label className="block text-xs font-black text-[#142D4E] uppercase tracking-wider mb-1.5">
                Budget / Price Range
              </label>
              <div className="relative">
                <select
                  value={priceRange}
                  onChange={(e) => setPriceRange(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs sm:text-sm text-[#142D4E] font-bold outline-none focus:border-[#D62839] focus:bg-white focus:ring-2 focus:ring-red-100 appearance-none cursor-pointer transition-all"
                >
                  <option value="all">Any Budget / All Prices</option>
                  <option value="0-2500000">Under ₹25 Lakh</option>
                  <option value="2500000-5000000">₹25 Lakh - ₹50 Lakh</option>
                  <option value="5000000-10000000">₹50 Lakh - ₹1 Crore</option>
                  <option value="10000000-30000000">₹1 Crore - ₹3 Crore</option>
                  <option value="30000000-100000000">₹3 Crore & Above</option>
                </select>
                <span className="absolute right-3.5 top-3.5 text-xs text-slate-400 pointer-events-none">
                  ▼
                </span>
              </div>
            </div>
          </div>

            {/* Sidebar CTA Buttons */}
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  fetchProperties();
                  setMobileFilterOpen(false);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#D62839] hover:bg-[#b81d2c] text-white text-xs font-black shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>🔍 Search Properties</span>
              </button>

              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="w-full py-2 px-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:text-[#D62839] hover:bg-white text-xs font-bold transition-all cursor-pointer"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          </aside>

        {/* ── RIGHT COLUMN: PROPERTIES SHOWCASE ── */}
        <main className="flex-1 min-w-0 w-full space-y-6">
            {/* Top Results Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-bold text-[#142D4E]">
                  Showing all {displayedProperties.length} results
                </span>
                {city && city !== 'all' && (
                  <span className="text-[11px] font-bold bg-[#eff6ff] text-[#2563eb] px-2.5 py-0.5 rounded-full border border-blue-200">
                    📍 {city}
                  </span>
                )}
                {area && (
                  <span className="text-[11px] font-bold bg-[#fff1f2] text-[#D62839] px-2.5 py-0.5 rounded-full border border-rose-200">
                    {area}
                  </span>
                )}
              </div>

              {/* Sort by & View Toggle */}
              <div className="flex items-center gap-3 self-end sm:self-auto">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="font-semibold">Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-[#142D4E] outline-none cursor-pointer"
                  >
                    <option value="default">Default</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="featured">Featured First</option>
                  </select>
                </div>

                <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-md text-xs cursor-pointer ${
                      viewMode === 'grid' ? 'bg-white shadow-xs text-[#142D4E]' : 'text-slate-400'
                    }`}
                    title="Grid View"
                  >
                    ▦
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-md text-xs cursor-pointer ${
                      viewMode === 'list' ? 'bg-white shadow-xs text-[#142D4E]' : 'text-slate-400'
                    }`}
                    title="List View"
                  >
                    ☰
                  </button>
                </div>
              </div>
            </div>

            {/* Loading Skeleton */}
            {loading && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="bg-white rounded-2xl border border-slate-200 p-4 h-80 animate-pulse">
                    <div className="w-full h-44 bg-slate-200 rounded-xl mb-4"></div>
                    <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
                    <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                  </div>
                ))}
              </div>
            )}

            {/* Properties Grid */}
            {!loading && displayedProperties.length > 0 && (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5'
                    : 'flex flex-col gap-4'
                }
              >
                {displayedProperties.map((prop) => {
                  const imageSrc =
                    prop.featuredImage ||
                    (Array.isArray(prop.images) && prop.images[0]
                      ? prop.images[0]
                      : 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80');

                  const priceRate =
                    prop.pricePerSqft ||
                    (prop.price && (prop.areaSqft || prop.size)
                      ? Math.round(Number(prop.price) / Number(prop.areaSqft || prop.size))
                      : null);

                  return (
                    <div
                      key={prop.id || prop._id}
                      className={`group bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-2xs hover:shadow-xl transition-all duration-300 flex flex-col hover:-translate-y-1 ${
                        viewMode === 'list' ? 'sm:flex-row' : ''
                      }`}
                    >
                      {/* Photo Container */}
                      <div
                        className={`relative overflow-hidden bg-slate-100 ${
                          viewMode === 'list' ? 'sm:w-64 aspect-[16/10] sm:aspect-auto' : 'aspect-[16/10]'
                        }`}
                      >
                        <img
                          src={imageSrc}
                          alt={prop.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />

                        {/* Badges Overlay matching Image 3 */}
                        <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-md text-[10.5px] font-bold bg-[#142D4E] text-white shadow-xs capitalize">
                            {prop.listingType === 'rent' ? 'For Rent' : 'For Sale'}
                          </span>
                          {prop.isVerified && (
                            <span className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-amber-600 text-white shadow-xs">
                              Verified
                            </span>
                          )}
                        </div>

                        {/* Property ID Badge (Top Right) */}
                        <div className="absolute top-3 right-3 z-10 bg-slate-900/85 backdrop-blur-md text-white px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold tracking-wide shadow-sm border border-white/20">
                          ID: {prop.uniqueCode || ('PA-' + String(prop._id || prop.id).slice(-6).toUpperCase())}
                        </div>

                        {/* Rate Tag over Image (Matching Image 3: '17000/ gaj' / per sq.ft - for Sale only) */}
                        {priceRate && prop.listingType !== 'rent' && (
                          <div className="absolute bottom-3 left-3 z-10 bg-black/75 backdrop-blur-sm text-white px-2.5 py-1 rounded-lg text-xs font-black">
                            ₹{priceRate.toLocaleString('en-IN')}/ {prop.sizeUnit || 'sqft'}
                          </div>
                        )}
                      </div>

                      {/* Card Body */}
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          {/* Price & BHK */}
                          <div className="flex items-baseline justify-between gap-2 mb-1 flex-wrap">
                            <strong className="text-lg font-black text-[#D62839]">
                              {formatPrice(prop.price, prop.listingType)}
                            </strong>
                            {prop.bhk && (
                              <span className="text-[11px] font-bold text-[#b45309] bg-[#fef3c7] px-2 py-0.5 rounded-md">
                                {prop.bhk}
                              </span>
                            )}
                          </div>

                          {/* Title */}
                          <Link to={`/property/${prop._id || prop.id}`}>
                            <h3 className="font-bold text-sm text-[#142D4E] line-clamp-1 hover:text-[#D62839] transition-colors mb-1 cursor-pointer">
                              {prop.title}
                            </h3>
                          </Link>

                          {/* Location */}
                          <p className="text-xs text-[#64748b] flex items-center gap-1 mb-2">
                            <span>📍</span>
                            <span className="truncate">
                              {prop.locality ? `${prop.locality}, ` : ''}
                              {prop.city}
                            </span>
                          </p>

                          {/* Property Specs */}
                          <div className="flex items-center gap-2 text-[11px] text-[#64748B] py-2 border-t border-slate-100 flex-wrap">
                            {(prop.size || prop.areaSqft) && (
                              <span>
                                <strong className="text-[#142D4E]">{prop.size || prop.areaSqft}</strong> {prop.sizeUnit || 'sq.ft'}
                              </span>
                            )}
                            <span>•</span>
                            <span className="capitalize">{prop.propertyType || 'Residential'}</span>
                            <span>•</span>
                            <span className="text-emerald-700 font-semibold">Verified</span>
                          </div>
                        </div>

                        {/* Action Buttons: Details & Contact (Calls Owner & logs lead, WhatsApp Chat removed per requirement) */}
                        <div className="pt-3 border-t border-slate-100 flex items-center gap-2 mt-2">
                          <Link
                            to={`/property/${prop._id || prop.id}`}
                            className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#142D4E] text-xs font-bold transition-colors"
                          >
                            Details
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleContactClick(prop)}
                            className="flex-1 py-2 px-3 rounded-xl bg-[#142D4E] hover:bg-[#0f233d] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                          >
                            <span>📞</span>
                            <span>Contact</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Empty State */}
            {!loading && displayedProperties.length === 0 && (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8 max-w-lg mx-auto shadow-2xs">
                <div className="w-14 h-14 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-3 text-2xl">
                  🔍
                </div>
                <h4 className="text-base font-bold text-[#142D4E]">
                  No properties found for this location & filter
                </h4>
                <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">
                  Try clearing some filter criteria, selecting a different city / area, or view all verified listings.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 px-5 py-2.5 rounded-xl bg-[#D62839] hover:bg-[#b81d2c] text-white text-xs font-bold shadow-md cursor-pointer transition-colors"
                >
                  Clear All Filters & Show All
                </button>
              </div>
            )}
          </main>
        </div>

        {/* ── ENQUIRY MODAL ── */}
        {selectedProperty && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-hw-fade">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#e2e8f0] relative">
              <button
                type="button"
                onClick={() => setSelectedProperty(null)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>

              <div className="mb-4">
                <span className="text-[10px] font-extrabold uppercase text-[#D62839] bg-[#fff1f2] px-2 py-0.5 rounded">
                  DIRECT PROPERTY ADDA ENQUIRY
                </span>
                <h3 className="text-lg font-extrabold text-[#142D4E] mt-1">
                  Connect with Owner / Dealer
                </h3>
                <p className="text-xs text-[#64748b] truncate mt-0.5">
                  Property: {selectedProperty.title}
                </p>
                <p className="text-sm font-bold text-[#D62839] mt-1">
                  {formatPrice(selectedProperty.price, selectedProperty.listingType)}
                </p>
              </div>

              {enquirySuccess ? (
                <div className="py-6 text-center space-y-2">
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full mx-auto flex items-center justify-center text-2xl font-bold">
                    ✓
                  </div>
                  <h4 className="font-extrabold text-[#142D4E] text-base">Enquiry Sent Successfully!</h4>
                  <p className="text-xs text-[#64748b]">
                    The property owner and Property Adda support team will contact you shortly on WhatsApp.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleEnquirySubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#142D4E] mb-1">
                      Your Name <span className="text-[#D62839]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Kumar"
                      value={enquiryData.name}
                      onChange={(e) => setEnquiryData({ ...enquiryData, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs outline-none focus:border-[#D62839] bg-[#f8fafc]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#142D4E] mb-1">
                      Phone Number <span className="text-[#D62839]">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="10-digit mobile number"
                      maxLength={10}
                      value={enquiryData.phone}
                      onChange={(e) =>
                        setEnquiryData({ ...enquiryData, phone: e.target.value.replace(/\D/g, '') })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs outline-none focus:border-[#D62839] bg-[#f8fafc] font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#142D4E] mb-1">Message (Optional)</label>
                    <textarea
                      rows={2}
                      placeholder="I am interested in scheduling a site visit or getting best price."
                      value={enquiryData.note}
                      onChange={(e) => setEnquiryData({ ...enquiryData, note: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-[#D62839] bg-[#f8fafc]"
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingEnquiry}
                    className="w-full py-3 px-4 rounded-xl bg-[#D62839] hover:bg-[#b81d2c] text-white text-xs font-extrabold shadow-md transition-all cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {submittingEnquiry ? 'Submitting & Dialing...' : '📞 Submit & Call Owner Now'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default LivePropertiesShowcase;
