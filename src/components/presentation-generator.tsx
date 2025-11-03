"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Upload,
  FileText,
  Zap,
  Loader2,
  CheckCircle,
  AlertCircle,
  X,
  Settings,
  Palette,
} from "lucide-react";
import { PRESENTATION_THEMES } from "@/lib/constants";
import { GenerationJob, Presentation } from "@/lib/types";

interface PresentationGeneratorProps {
  onGenerationStart: (job: GenerationJob) => void;
  onGenerationComplete: (presentation: Presentation) => void;
  onGenerationError: (error: string) => void;
  isGenerating: boolean;
  currentJob: GenerationJob | null;
}

export default function PresentationGenerator({
  onGenerationStart,
  onGenerationComplete,
  onGenerationError,
  isGenerating,
  currentJob,
}: PresentationGeneratorProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [instructions, setInstructions] = useState("");
  const [selectedTheme, setSelectedTheme] = useState("MODERN");
  const [slideCount, setSlideCount] = useState(8);
  const [language, setLanguage] = useState<"en" | "id" | "both">("id");
  const [isDragging, setIsDragging] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0];
      if (file.type === "application/pdf") {
        setSelectedFile(file);
      } else {
        onGenerationError("Hanya file PDF yang diperbolehkan");
      }
    }
  }, [onGenerationError]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
    },
    multiple: false,
    disabled: isGenerating,
    onDragEnter: () => setIsDragging(true),
    onDragLeave: () => setIsDragging(false),
  });

  const handleGenerate = async () => {
    if (!selectedFile) {
      onGenerationError("Silakan pilih file PDF terlebih dahulu");
      return;
    }

    try {
      onGenerationStart({
        id: `job_${Date.now()}`,
        userId: "",
        status: "pending",
        progress: 0,
        currentStep: "Memulai generasi...",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("instructions", instructions);
      formData.append("theme", selectedTheme);
      formData.append("slideCount", slideCount.toString());
      formData.append("language", language);
      formData.append("exportFormat", "pptx");

      const response = await fetch("/api/generate", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || "Generasi gagal");
      }

      // Poll for job status
      const jobId = result.data.jobId;
      pollJobStatus(jobId);

    } catch (error) {
      onGenerationError(error instanceof Error ? error.message : "Terjadi kesalahan");
    }
  };

  const pollJobStatus = async (jobId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/status/${jobId}`);
        const result = await response.json();

        if (result.success) {
          const job = result.data;

          if (job.status === "completed" && job.result) {
            clearInterval(pollInterval);

            // Get full presentation details
            const presentationResponse = await fetch(`/api/presentations/${job.result.id}`);
            const presentationResult = await presentationResponse.json();

            if (presentationResult.success) {
              onGenerationComplete(presentationResult.data);
            } else {
              onGenerationError("Gagal mengambil detail presentasi");
            }
          } else if (job.status === "failed") {
            clearInterval(pollInterval);
            onGenerationError(job.error || "Generasi gagal");
          } else {
            // Update current job status
            onGenerationStart({
              id: job.id,
              userId: "",
              status: job.status,
              progress: job.progress,
              currentStep: job.currentStep || "Memproses...",
              createdAt: new Date(job.createdAt),
              updatedAt: new Date(job.updatedAt),
            });
          }
        } else {
          clearInterval(pollInterval);
          onGenerationError("Gagal memeriksa status generasi");
        }
      } catch (error) {
        clearInterval(pollInterval);
        onGenerationError("Gagal memeriksa status generasi");
      }
    }, 2000); // Poll every 2 seconds
  };

  const removeFile = () => {
    setSelectedFile(null);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      {/* Left Column - File Upload */}
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Upload Dokumen
            </CardTitle>
            <CardDescription>
              Upload file PDF yang akan dianalisis untuk membuat presentasi
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedFile ? (
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
                  ${isDragActive ? "border-blue-500 bg-blue-50 dark:bg-blue-950" : "border-gray-300 dark:border-gray-600"}
                  ${isGenerating ? "opacity-50 cursor-not-allowed" : "hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/50"}
                `}
              >
                <input {...getInputProps()} />
                <div className="space-y-4">
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mx-auto">
                    <FileText className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-lg font-medium">
                      {isDragActive ? "Drop file di sini" : "Drag & drop PDF Anda"}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      atau klik untuk browse file
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Maksimal 50MB, format PDF saja
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <FileText className="w-6 h-6 text-blue-600" />
                    <div>
                      <p className="font-medium">{selectedFile.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatFileSize(selectedFile.size)}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={removeFile}
                    disabled={isGenerating}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Pengaturan Presentasi
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="theme">Tema</Label>
              <Select value={selectedTheme} onValueChange={setSelectedTheme} disabled={isGenerating}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih tema" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PRESENTATION_THEMES).map(([key, theme]) => (
                    <SelectItem key={key} value={key}>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-4 h-4 rounded"
                          style={{ backgroundColor: theme.primaryColor }}
                        />
                        {theme.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="slideCount">Jumlah Slide</Label>
              <Input
                id="slideCount"
                type="number"
                min="1"
                max="20"
                value={slideCount}
                onChange={(e) => setSlideCount(parseInt(e.target.value) || 1)}
                disabled={isGenerating}
              />
            </div>

            <div>
              <Label htmlFor="language">Bahasa</Label>
              <Select value={language} onValueChange={(value: any) => setLanguage(value)} disabled={isGenerating}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih bahasa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="id">Bahasa Indonesia</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="both">Keduanya</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="instructions">Instruksi Tambahan (Opsional)</Label>
              <Textarea
                id="instructions"
                placeholder="Contoh: Fokus pada data statistik, buat slide yang lebih visual, dll."
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                disabled={isGenerating}
                rows={3}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Column - Generation Status */}
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5" />
              Status Generasi
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!isGenerating && !currentJob ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Zap className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-muted-foreground">
                  Siap untuk membuat presentasi dengan AI
                </p>
              </div>
            ) : isGenerating && currentJob ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Status</span>
                  <span className="text-sm text-muted-foreground capitalize">
                    {currentJob.status}
                  </span>
                </div>

                <Progress value={currentJob.progress} className="h-2" />

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Progress</span>
                    <span>{currentJob.progress}%</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {currentJob.currentStep}
                  </div>
                </div>

                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Presentasi sedang dibuat. Ini mungkin memakan waktu beberapa menit tergantung
                    pada kompleksitas dokumen Anda.
                  </AlertDescription>
                </Alert>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <p className="text-green-600 font-medium">Presentasi selesai dibuat!</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Lihat tab Preview untuk hasilnya
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="w-5 h-5" />
              Preview Tema
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className="rounded-lg p-6 border-2"
              style={{
                backgroundColor: PRESENTATION_THEMES[selectedTheme as keyof typeof PRESENTATION_THEMES].backgroundColor,
                borderColor: PRESENTATION_THEMES[selectedTheme as keyof typeof PRESENTATION_THEMES].primaryColor,
              }}
            >
              <h3
                className="text-xl font-bold mb-2"
                style={{
                  color: PRESENTATION_THEMES[selectedTheme as keyof typeof PRESENTATION_THEMES].primaryColor,
                  fontFamily: PRESENTATION_THEMES[selectedTheme as keyof typeof PRESENTATION_THEMES].fontFamily,
                }}
              >
                Sample Slide Title
              </h3>
              <p
                className="text-sm mb-3"
                style={{
                  color: PRESENTATION_THEMES[selectedTheme as keyof typeof PRESENTATION_THEMES].secondaryColor,
                  fontFamily: PRESENTATION_THEMES[selectedTheme as keyof typeof PRESENTATION_THEMES].fontFamily,
                }}
              >
                Subtitle atau deskripsi singkat
              </p>
              <ul
                className="space-y-1 text-sm"
                style={{
                  color: PRESENTATION_THEMES[selectedTheme as keyof typeof PRESENTATION_THEMES].textColor,
                  fontFamily: PRESENTATION_THEMES[selectedTheme as keyof typeof PRESENTATION_THEMES].fontFamily,
                }}
              >
                <li>• Poin pertama dengan penjelasan singkat</li>
                <li>• Poin kedua yang relevan</li>
                <li>• Poin ketiga sebagai penutup</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        <Button
          onClick={handleGenerate}
          disabled={!selectedFile || isGenerating}
          className="w-full h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
          size="lg"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Membuat Presentasi...
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 mr-2" />
              Buat Presentasi dengan AI
            </>
          )}
        </Button>
      </div>
    </div>
  );
}