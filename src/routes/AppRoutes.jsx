import { Routes, Route } from 'react-router-dom';
import LocationSelector from '../views/LocationSelector';
import SearchForm from '../views/SearchForm';
import SearchResults from '../views/SearchResults';
import AllOwners from '../views/AllOwners';
import RecordDetail from '../views/RecordDetail';
import Layout from '../components/Layout';

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/district/:districtCode/tehsil/:tehsilCode/village/:villageCode/detail" element={<RecordDetail />} />
      <Route path="*" element={
        <Layout>
          <Routes>
            <Route path="/" element={<LocationSelector />} />
            <Route path="/district/:districtCode/tehsil/:tehsilCode/village/:villageCode/search" element={<SearchForm />} />
            <Route path="/district/:districtCode/tehsil/:tehsilCode/village/:villageCode/owners" element={<AllOwners />} />
            <Route path="/district/:districtCode/tehsil/:tehsilCode/village/:villageCode/results" element={<SearchResults />} />
            <Route path="*" element={<LocationSelector />} />
          </Routes>
        </Layout>
      } />
    </Routes>
  );
};

export default AppRoutes;
