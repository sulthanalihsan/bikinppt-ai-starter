"use client";

import { SignInButton, SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Upload,
  FileText,
  Zap,
  Download,
  Eye,
  Settings,
  CheckCircle,
  AlertCircle,
  Loader2,
  ExternalLink,
  FileDown,
  Trash2,
} from "lucide-react";
import { PRESENTATION_THEMES } from "@/lib/constants";
import { GenerationJob, Presentation } from "@/lib/types";
import PresentationGenerator from "@/components/presentation-generator";
import PresentationViewer from "@/components/presentation-viewer";
import PresentationList from "@/components/presentation-list";

export default function Home() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentJob, setCurrentJob] = useState<GenerationJob | null>(null);
  const [activePresentation, setActivePresentation] = useState<Presentation | null>(null);
  const [activeTab, setActiveTab] = useState("generate");

  const handleGenerationStart = (job: GenerationJob) => {
    setCurrentJob(job);
    setIsGenerating(true);
  };

  const handleGenerationComplete = (presentation: Presentation) => {
    setActivePresentation(presentation);
    setIsGenerating(false);
    setCurrentJob(null);
    setActiveTab("preview");
  };

  const handleGenerationError = (error: string) => {
    setIsGenerating(false);
    setCurrentJob(null);
    console.error("Generation failed:", error);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <h1 className="text-xl font-bold">BikinPPT.ai</h1>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <ThemeToggle />
              <SignedOut>
                <SignInButton>
                  <Button>Sign In</Button>
                </SignInButton>
              </SignedOut>
              <SignedIn>
                <UserButton />
              </SignedIn>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <SignedOut>
          {/* Landing Page */}
          <div className="max-w-4xl mx-auto text-center py-16">
            <div className="mb-8">
              <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">
                Bikin Presentasi dengan AI
              </h1>
              <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
                Upload dokumen PDF Anda dan biarkan AI membuat presentasi yang menarik dalam hitungan menit.
                Dukungan bahasa Indonesia dan Inggris.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-12">
              <Card className="text-center">
                <CardHeader>
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Upload className="w-6 h-6 text-blue-600" />
                  </div>
                  <CardTitle className="text-lg">Upload PDF</CardTitle>
                  <CardDescription>
                    Upload dokumen PDF Anda, teks atau gambar akan diproses secara otomatis
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="text-center">
                <CardHeader>
                  <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Zap className="w-6 h-6 text-purple-600" />
                  </div>
                  <CardTitle className="text-lg">AI Analysis</CardTitle>
                  <CardDescription>
                    AI menganalisis konten dan membuat poin-poin penting dengan struktur yang jelas
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="text-center">
                <CardHeader>
                  <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Download className="w-6 h-6 text-green-600" />
                  </div>
                  <CardTitle className="text-lg">Download</CardTitle>
                  <CardDescription>
                    Preview hasil dan download sebagai PPTX atau PDF
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-8">
              <h2 className="text-2xl font-bold mb-4">Siap Mencoba?</h2>
              <p className="text-muted-foreground mb-6">
                Mulai buat presentasi profesional dengan AI sekarang juga. Gratis untuk mencoba!
              </p>
              <SignInButton>
                <Button size="lg" className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                  Mulai Sekarang
                </Button>
              </SignInButton>
            </div>
          </div>
        </SignedOut>

        <SignedIn>
          {/* Application */}
          <div className="max-w-7xl mx-auto">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="generate">Buat Presentasi</TabsTrigger>
                <TabsTrigger value="preview">Preview</TabsTrigger>
                <TabsTrigger value="library">Library Saya</TabsTrigger>
              </TabsList>

              <TabsContent value="generate" className="space-y-6">
                <PresentationGenerator
                  onGenerationStart={handleGenerationStart}
                  onGenerationComplete={handleGenerationComplete}
                  onGenerationError={handleGenerationError}
                  isGenerating={isGenerating}
                  currentJob={currentJob}
                />
              </TabsContent>

              <TabsContent value="preview" className="space-y-6">
                <PresentationViewer
                  presentation={activePresentation}
                  onEdit={() => setActiveTab("generate")}
                />
              </TabsContent>

              <TabsContent value="library" className="space-y-6">
                <PresentationList
                  onSelectPresentation={(presentation) => {
                    setActivePresentation(presentation);
                    setActiveTab("preview");
                  }}
                />
              </TabsContent>
            </Tabs>
          </div>
        </SignedIn>
      </main>
    </div>
  );
}
