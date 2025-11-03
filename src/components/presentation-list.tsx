"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Search,
  Filter,
  Eye,
  Download,
  Trash2,
  Calendar,
  FileText,
  Sliders,
  Loader2,
  Plus,
} from "lucide-react";
import { Presentation, PresentationStatus } from "@/lib/types";

interface PresentationListProps {
  onSelectPresentation: (presentation: Presentation) => void;
}

export default function PresentationList({ onSelectPresentation }: PresentationListProps) {
  const [presentations, setPresentations] = useState<Presentation[]>([]);
  const [filteredPresentations, setFilteredPresentations] = useState<Presentation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<PresentationStatus | "all">("all");
  const [sortBy, setSortBy] = useState<"createdAt" | "updatedAt" | "title">("updatedAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  useEffect(() => {
    fetchPresentations();
  }, []);

  useEffect(() => {
    filterAndSortPresentations();
  }, [presentations, searchQuery, statusFilter, sortBy, sortOrder]);

  const fetchPresentations = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/presentations");
      const result = await response.json();

      if (result.success) {
        setPresentations(result.data);
      } else {
        console.error("Failed to fetch presentations:", result.error);
      }
    } catch (error) {
      console.error("Error fetching presentations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterAndSortPresentations = () => {
    let filtered = [...presentations];

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(p =>
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(p => p.status === statusFilter);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortBy) {
        case "createdAt":
          aValue = new Date(a.metadata.createdAt).getTime();
          bValue = new Date(b.metadata.createdAt).getTime();
          break;
        case "updatedAt":
          aValue = new Date(a.metadata.updatedAt).getTime();
          bValue = new Date(b.metadata.updatedAt).getTime();
          break;
        case "title":
          aValue = a.title.toLowerCase();
          bValue = b.title.toLowerCase();
          break;
        default:
          aValue = a.title.toLowerCase();
          bValue = b.title.toLowerCase();
      }

      if (sortOrder === "asc") {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

    setFilteredPresentations(filtered);
  };

  const handleDeletePresentation = async (presentationId: string, event: React.MouseEvent) => {
    event.stopPropagation();

    if (!confirm("Apakah Anda yakin ingin menghapus presentasi ini?")) {
      return;
    }

    try {
      const response = await fetch(`/api/presentations/${presentationId}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (result.success) {
        setPresentations(presentations.filter(p => p.id !== presentationId));
      } else {
        alert("Gagal menghapus presentasi: " + result.error);
      }
    } catch (error) {
      console.error("Error deleting presentation:", error);
      alert("Gagal menghapus presentasi");
    }
  };

  const getStatusColor = (status: PresentationStatus) => {
    switch (status) {
      case "completed":
        return "text-green-600 bg-green-100 dark:bg-green-900";
      case "failed":
        return "text-red-600 bg-red-100 dark:bg-red-900";
      case "generating":
      case "analyzing":
        return "text-blue-600 bg-blue-100 dark:bg-blue-900";
      default:
        return "text-gray-600 bg-gray-100 dark:bg-gray-900";
    }
  };

  const getStatusText = (status: PresentationStatus) => {
    switch (status) {
      case "completed":
        return "Selesai";
      case "failed":
        return "Gagal";
      case "generating":
        return "Membuat";
      case "analyzing":
        return "Menganalisis";
      case "pending":
        return "Menunggu";
      case "cancelled":
        return "Dibatalkan";
      default:
        return status;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Memuat presentasi...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Library Presentasi</h2>
          <p className="text-muted-foreground">
            Kelola semua presentasi yang telah Anda buat
          </p>
        </div>
        <Button onClick={() => window.location.reload()}>
          <Plus className="w-4 h-4 mr-2" />
          Buat Baru
        </Button>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Cari presentasi..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={(value: any) => setStatusFilter(value)}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="completed">Selesai</SelectItem>
                <SelectItem value="generating">Membuat</SelectItem>
                <SelectItem value="failed">Gagal</SelectItem>
                <SelectItem value="pending">Menunggu</SelectItem>
              </SelectContent>
            </Select>

            {/* Sort */}
            <Select value={`${sortBy}-${sortOrder}`} onValueChange={(value) => {
              const [field, order] = value.split('-');
              setSortBy(field as any);
              setSortOrder(order as any);
            }}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Urutkan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updatedAt-desc">Terbaru</SelectItem>
                <SelectItem value="updatedAt-asc">Terlama</SelectItem>
                <SelectItem value="title-asc">Judul A-Z</SelectItem>
                <SelectItem value="title-desc">Judul Z-A</SelectItem>
                <SelectItem value="createdAt-desc">Dibuat Baru</SelectItem>
                <SelectItem value="createdAt-asc">Dibuat Lama</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Presentations Grid */}
      {filteredPresentations.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-12 h-12 text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold mb-2">
            {searchQuery || statusFilter !== "all" ? "Tidak Ada Hasil" : "Belum Ada Presentasi"}
          </h3>
          <p className="text-muted-foreground mb-4">
            {searchQuery || statusFilter !== "all"
              ? "Coba ubah filter atau kata kunci pencarian"
              : "Buat presentasi pertama Anda untuk memulai"
            }
          </p>
          {(searchQuery || statusFilter !== "all") ? (
            <Button variant="outline" onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
            }}>
              Reset Filter
            </Button>
          ) : (
            <Button onClick={() => window.location.reload()}>
              <Plus className="w-4 h-4 mr-2" />
              Buat Presentasi
            </Button>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPresentations.map((presentation) => (
            <Card
              key={presentation.id}
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => onSelectPresentation(presentation)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 mr-2">
                    <CardTitle className="text-lg line-clamp-2">{presentation.title}</CardTitle>
                    {presentation.description && (
                      <CardDescription className="line-clamp-2 mt-1">
                        {presentation.description}
                      </CardDescription>
                    )}
                  </div>
                  <div className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(presentation.status)}`}>
                    {getStatusText(presentation.status)}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                {/* Theme Preview */}
                <div
                  className="rounded-lg p-3 mb-4 border"
                  style={{
                    backgroundColor: presentation.theme.backgroundColor,
                    borderColor: presentation.theme.primaryColor,
                  }}
                >
                  <div
                    className="text-sm font-bold mb-1"
                    style={{
                      color: presentation.theme.primaryColor,
                      fontFamily: presentation.theme.fontFamily,
                    }}
                  >
                    {presentation.title.substring(0, 30)}...
                  </div>
                  <div
                    className="text-xs space-y-1"
                    style={{
                      color: presentation.theme.textColor,
                      fontFamily: presentation.theme.fontFamily,
                    }}
                  >
                    <div>• Slide {presentation.metadata.slideCount}</div>
                    <div>• {presentation.theme.name}</div>
                  </div>
                </div>

                {/* Metadata */}
                <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(presentation.metadata.updatedAt).toLocaleDateString()}
                  </div>
                  <div className="flex items-center gap-1">
                    <Sliders className="w-3 h-3" />
                    {presentation.slides.length} slide
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPresentation(presentation);
                    }}
                  >
                    <Eye className="w-3 h-3 mr-1" />
                    Lihat
                  </Button>
                  {presentation.status === "completed" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(`/api/download/pptx?presentationId=${presentation.id}`);
                      }}
                    >
                      <Download className="w-3 h-3" />
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => handleDeletePresentation(presentation.id, e)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}