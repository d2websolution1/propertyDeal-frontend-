// HousingExperts.jsx (Live Admin-controlled from MongoDB HomeSection: housing_experts)
import React, { useRef, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "https://propertydeal-backend-w3yk.onrender.com/api";

const parseItems = (raw) => {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const HousingExperts = ({ sectionKey = "housing_experts" }) => {
  const [section, setSection] = useState(null);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);

  useEffect(() => {
    setLoading(true);
    axios
      .get(`${API_BASE_URL}/home-sections/${sectionKey}`)
      .then((res) => setSection(res.data))
      .catch(() => setSection(null))
      .finally(() => setLoading(false));
  }, [sectionKey]);

  const scrollNext = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 300, behavior: "smooth" });
    }
  };

  const experts = parseItems(section?.items);
  if (!loading && (!section || experts.length === 0)) return null;

  return (
    <section className="max-w-[1200px] mx-auto px-4 py-8">
      {/* Heading */}
      <div className="mb-5">
        <h2 className="text-2xl md:text-3xl text-[#0b1a2e] font-bold">
          {loading ? "Housing Experts" : (section?.title || "Housing Experts")}
        </h2>
        {section?.subtitle && (
          <p className="text-gray-500 text-sm mt-1">{section.subtitle}</p>
        )}
      </div>

      {/* Cards row */}
      {!loading && (
        <div className="relative">
          <div
            ref={scrollRef}
            className="flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-1 [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: "none" }}
          >
            {experts.map((expert, idx) => {
              const localitiesList = Array.isArray(expert.localities)
                ? expert.localities
                : String(expert.location || "")
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);

              const CardWrapper = expert.link ? Link : "div";
              const wrapperProps = expert.link
                ? { to: expert.link, onClick: () => window.scrollTo({ top: 0, behavior: "smooth" }) }
                : {};

              return (
                <CardWrapper
                  key={expert.id || idx}
                  {...wrapperProps}
                  className="snap-start flex-shrink-0 w-[260px] rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow bg-white block"
                >
                  {/* Avatar + name + badge */}
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-11 h-11 rounded-full overflow-hidden flex-shrink-0 bg-slate-100">
                      <img
                        src={
                          expert.image ||
                          expert.avatar ||
                          "https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=100&h=100&fit=crop&auto=format"
                        }
                        alt={expert.title || expert.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <h3 className="text-[#0b1a2e] font-bold text-sm leading-tight">
                        {expert.title || expert.name}
                      </h3>
                      <span className="inline-block mt-1 bg-[#fdeccb] text-[#b45309] text-[10px] font-bold px-2 py-0.5 rounded uppercase">
                        {expert.badge || "HOUSING EXPERT"}
                      </span>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-6 mb-3">
                    {(expert.subtitle || expert.experience) && (
                      <div>
                        <p className="text-[#0b1a2e] font-bold text-sm">
                          {expert.subtitle || expert.experience}
                        </p>
                        <p className="text-gray-400 text-xs">Experience</p>
                      </div>
                    )}
                    {(expert.price || expert.listings) && (
                      <div>
                        <p className="text-[#0b1a2e] font-bold text-sm">
                          {expert.price || expert.listings}
                        </p>
                        <p className="text-gray-400 text-xs">Total listings</p>
                      </div>
                    )}
                  </div>

                  {/* Locality pills */}
                  {localitiesList.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {localitiesList.map((loc, i) => (
                        <span
                          key={i}
                          className="bg-gray-100 text-gray-600 text-[11px] px-2.5 py-1 rounded-full"
                        >
                          {loc}
                        </span>
                      ))}
                    </div>
                  )}
                </CardWrapper>
              );
            })}
          </div>

          {/* Next arrow */}
          <button
            type="button"
            onClick={scrollNext}
            className="hidden md:flex absolute top-[70px] right-0 translate-x-1/2 w-10 h-10 rounded-full bg-white shadow-md hover:shadow-lg text-[#0b1a2e] items-center justify-center transition-shadow z-10 cursor-pointer"
            aria-label="See more experts"
          >
            <i className="fas fa-arrow-right"></i>
          </button>
        </div>
      )}
    </section>
  );
};

export default HousingExperts;
