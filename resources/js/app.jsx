import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './AppLayout';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
import ListingsPage from './pages/ListingsPage';
import SaleContractPage from './pages/SaleContractPage';
import RentContractPage from './pages/RentContractPage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import BuildingListingsPage from './pages/BuildingListingsPage';
import OwnersPage from './pages/OwnersPage';
import OwnerDetailPage from './pages/OwnerDetailPage';
import AdminsPage from './pages/AdminsPage';
import MapPage from './pages/MapPage';
import ArchivePage from './pages/ArchivePage';
import TrashPage from './pages/TrashPage';
import SoldPage from './pages/SoldPage';
import FavoritesPage from './pages/FavoritesPage';
import ContractsArchivePage from './pages/ContractsArchivePage';
import SettingsPage from './pages/SettingsPage';
import ListingTypesPage from './pages/ListingTypesPage';
import SuperAdminPage from './pages/SuperAdminPage';
import SuperAdminDetailPage from './pages/SuperAdminDetailPage';
import SuperAdminContractPage from './pages/SuperAdminContractPage';
import ClientContractsPage from './pages/ClientContractsPage';
import ClientContractDetailPage from './pages/ClientContractDetailPage';
import ClientContractsA4Page from './pages/ClientContractsA4Page';

const container = document.getElementById('app');
const root = createRoot(container);

root.render(
    <BrowserRouter>
        <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<AppLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/listings" element={<ListingsPage />} />
                <Route path="/listings/sale/:id" element={<SaleContractPage />} />
                <Route path="/listings/rent/:id" element={<RentContractPage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/projects/:id" element={<ProjectDetailPage />} />
                <Route path="/projects/:id/buildings/:buildingId/listings" element={<BuildingListingsPage />} />
                <Route path="/owners" element={<OwnersPage />} />
                <Route path="/owners/:id" element={<OwnerDetailPage />} />
                <Route path="/admins" element={<AdminsPage />} />
                <Route path="/map" element={<MapPage />} />
                <Route path="/archive" element={<ArchivePage />} />
                <Route path="/trash" element={<TrashPage />} />
                <Route path="/sold" element={<SoldPage />} />
                <Route path="/favorites" element={<FavoritesPage />} />
                <Route path="/contracts-archive" element={<ContractsArchivePage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/settings/listing-types" element={<ListingTypesPage />} />
                <Route path="/super-admin/admins" element={<SuperAdminPage />} />
                <Route path="/super-admin/admins/:adminId" element={<SuperAdminDetailPage />} />
                <Route path="/super-admin/admins/:adminId/contracts/:contractId" element={<SuperAdminContractPage />} />
                <Route path="/clients/:id/contracts" element={<ClientContractsPage />} />
                <Route path="/clients/:id/contracts/a4" element={<ClientContractsA4Page />} />
                <Route path="/clients/:id/contracts/:contractId" element={<ClientContractDetailPage />} />
            </Route>
        </Routes>
    </BrowserRouter>
);
