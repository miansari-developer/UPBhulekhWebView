import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useBhulekh } from '../hooks/useBhulekh';
import { SearchIcon, CloseIcon } from '../components/Layout';
import HindiKeyboard from '../components/HindiKeyboard';
import LandTypeKeyboard from '../components/LandTypeKeyboard';

const ChevronDownIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
    <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
  </svg>
);

const SEARCH_OPTIONS = [
  { value: 'khasra', label: 'खसरा संख्या' },
  { value: 'khata', label: 'खाता संख्या' },
  { value: 'name', label: 'खातेदार नाम' },
  { value: 'landType', label: 'भूमि श्रेणी' },
  { value: 'allOwner', label: 'सभी खातेदार' },
];

const getSearchMeta = (searchBy) => {
  if (searchBy === 'khasra') {
    return {
      label: 'खसरा संख्या',
      placeholder: 'खसरा संख्या दर्ज करें',
      type: 'number',
      inputMode: 'numeric',
      readOnly: false
    };
  }
  if (searchBy === 'khata') {
    return {
      label: 'खाता संख्या',
      placeholder: 'खाता संख्या दर्ज करें',
      type: 'number',
      inputMode: 'numeric',
      readOnly: false
    };
  }
  if (searchBy === 'landType') {
    return {
      label: 'भूमि श्रेणी',
      placeholder: 'नीचे से भूमि का प्रकार चुनें',
      type: 'text',
      inputMode: 'none',
      readOnly: true
    };
  }
  return {
    label: 'खातेदार का नाम',
    placeholder: 'खातेदार का नाम दर्ज करें',
    type: 'text',
    inputMode: 'none',
    readOnly: false
  };
};

const SearchForm = () => {
  const { districtCode, tehsilCode, villageCode } = useParams();
  const {
    selectedDistrict,
    selectedTehsil,
    selectedVillage,
    fasliYearData,
    fasliYear,
    setFasliYear,
    searchBy,
    setSearchBy,
    searchValue,
    setSearchValue,
    performSearch,
    fetchAllOwners,
    hydrateLocationFromParams,
    isSearchingResults,
    isFetchingOwners,
    searchPhase,
    resetSearchStatus
  } = useBhulekh();
  const navigate = useNavigate();
  const nameInputRef = useRef(null);

  useEffect(() => {
    resetSearchStatus();
    return () => resetSearchStatus();
  }, [resetSearchStatus]);

  useEffect(() => {
    let active = true;
    if (!selectedVillage) {
      hydrateLocationFromParams(districtCode, tehsilCode, villageCode).then((ok) => {
        if (active && !ok) {
          navigate('/');
        }
      });
    }
    return () => {
      active = false;
    };
  }, [selectedVillage, districtCode, tehsilCode, villageCode, hydrateLocationFromParams, navigate]);

  const onSearch = async (e) => {
    if (e) e.preventDefault();
    if (searchBy === 'allOwner') {
      const success = await fetchAllOwners();
      if (success) {
        navigate(`/district/${districtCode}/tehsil/${tehsilCode}/village/${villageCode}/owners`);
      }
      return;
    }

    const success = await performSearch();
    if (success) {
      navigate(`/district/${districtCode}/tehsil/${tehsilCode}/village/${villageCode}/results`);
    }
  };

  const fasliOptions = (() => {
    const rawList = Array.isArray(fasliYearData)
      ? fasliYearData
      : fasliYearData && typeof fasliYearData === 'object'
        ? [fasliYearData]
        : [];
    const normalized = rawList
      .map((item) => {
        if (typeof item === 'string' || typeof item === 'number') {
          const val = String(item);
          return { value: val, label: val };
        }
        if (item && typeof item === 'object') {
          const val = String(item.value ?? item.fasli_year ?? item.code ?? item.id ?? '');
          const label = String(item.text ?? item.label ?? item.fasli_year_desc ?? item.name ?? val);
          return val ? { value: val, label } : null;
        }
        return null;
      })
      .filter(Boolean);

    if (!normalized.some((opt) => opt.value === '999')) {
      normalized.unshift({ value: '999', label: 'वर्तमान फसली' });
    }
    return normalized;
  })();

  const isBusy = isSearchingResults || isFetchingOwners || searchPhase !== 'idle';
  const busyText =
    searchPhase === 'parsing'
      ? 'डेटा प्रोसेस हो रहा है...'
      : 'खोज की जा रही है...';

  const searchMeta = getSearchMeta(searchBy);

  const handleModeChange = (nextMode) => {
    if (nextMode !== searchBy) {
      setSearchBy(nextMode);
      setSearchValue('');
    }
  };
  const villageName = selectedVillage?.vname || selectedVillage?.village_name || '';
  const locationSummary = [
    selectedDistrict?.district_name,
    selectedTehsil?.tehsil_name,
    villageName
  ]
    .filter(Boolean)
    .join(' » ');

  return (
    <div className="search-form-container">
      <div className="search-form-wrapper">
        <div className="page-section-header">
          <div className="page-section-icon">
            <SearchIcon />
          </div>
          <div className="page-section-text">
            <h2 className="page-section-title">खतौनी खोजें</h2>
            <p className="page-section-subtitle">
              {locationSummary || 'खसरा, खाता या खातेदार के नाम से खोजें'}
            </p>
          </div>
        </div>

        <form className="search-form-card" onSubmit={onSearch}>
          <div className="form-group">
            <label className="form-label" htmlFor="fasli-year-select">फसली वर्ष</label>
            <div className="form-select-wrapper">
              <select
                id="fasli-year-select"
                className="form-select"
                value={fasliYear}
                onChange={(e) => setFasliYear(e.target.value)}
              >
                {fasliOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="search-option-select">खोज का विकल्प चुनें</label>
            <div className="form-select-wrapper">
              <select
                id="search-option-select"
                className="form-select"
                value={searchBy}
                onChange={(e) => handleModeChange(e.target.value)}
              >
                {SEARCH_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon />
            </div>
          </div>

          {searchBy === 'allOwner' ? (
            <div className="all-owner-info-box">
              चयनित ग्राम के सभी खातेदारों की सूची देखने के लिए नीचे दिए गए बटन पर टैप करें।
            </div>
          ) : (
            <div className="form-group">
              <label className="form-label" htmlFor="bhulekh-search-input">
                {searchMeta.label}
              </label>
              <div className="form-input-wrapper">
                <input
                  id="bhulekh-search-input"
                  ref={nameInputRef}
                  className="form-input"
                  type={searchMeta.type}
                  placeholder={searchMeta.placeholder}
                  value={searchValue}
                  onChange={(e) => {
                    if (searchBy !== 'landType') {
                      setSearchValue(e.target.value);
                    }
                  }}
                  inputMode={searchMeta.inputMode}
                  readOnly={searchMeta.readOnly}
                  required
                />
                {searchValue && (
                  <button
                    type="button"
                    className="form-input-clear"
                    onClick={() => {
                      setSearchValue('');
                      nameInputRef.current?.focus();
                    }}
                    aria-label="Clear input"
                  >
                    <CloseIcon />
                  </button>
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            className="submit-button search-submit-button"
            disabled={isBusy}
          >
            {isBusy ? (
              <>
                <span className="button-spinner" aria-hidden="true" />
                <span>{busyText}</span>
              </>
            ) : searchBy === 'allOwner' ? (
              'सभी खातेदार देखें'
            ) : (
              'खोजें'
            )}
          </button>
        </form>

        {searchBy === 'name' && (
          <HindiKeyboard
            inputRef={nameInputRef}
            value={searchValue}
            onChange={setSearchValue}
          />
        )}

        {searchBy === 'landType' && (
          <LandTypeKeyboard
            value={searchValue}
            onSelect={(item) => setSearchValue(item.land_type)}
          />
        )}
      </div>
    </div>
  );
};

export default SearchForm;
