'use client'

import { useState, useRef } from 'react'
import {
  Upload,
  Sparkles,
  Download,
  Settings,
  CheckCircle,
  AlertCircle,
  Loader2,
  FileText,
  Search,
  TrendingUp,
  Target,
  Award,
  Zap,
  Copy,
  Check,
} from 'lucide-react'
import JSZip from 'jszip'

interface ExtensionData {
  name: string
  version: string
  description: string
  permissions: string[]
  category?: string
  manifest: any
  hasIcons: boolean
  hasScreenshots: boolean
  fileCount: number
}

interface OptimizedContent {
  title: string
  shortDescription: string
  detailedDescription: string
  keywords: string[]
  tagline: string
  features: string[]
  benefits: string[]
  targetAudience: string
  useCases: string[]
  seoScore: number
  improvements: string[]
  competitorAnalysis: string
}

interface LLMProvider {
  id: string
  name: string
  enabled: boolean
  apiKey: string
}

export default function Home() {
  const [showSettings, setShowSettings] = useState(false)
  const [extensionData, setExtensionData] = useState<ExtensionData | null>(null)
  const [optimizedContent, setOptimizedContent] = useState<OptimizedContent | null>(null)
  const [loading, setLoading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState<Record<string, boolean>>({})
  const [uploadMode, setUploadMode] = useState<'zip' | 'manifest' | 'files'>('zip')
  
  const fileInputRef = useRef<HTMLInputElement>(null)
  const manifestInputRef = useRef<HTMLInputElement>(null)
  const filesInputRef = useRef<HTMLInputElement>(null)

  const [providers, setProviders] = useState<LLMProvider[]>([
    { id: 'groq', name: 'Groq', enabled: false, apiKey: '' },
    { id: 'google', name: 'Google Gemini', enabled: false, apiKey: '' },
    { id: 'openai', name: 'OpenAI', enabled: false, apiKey: '' },
    { id: 'anthropic', name: 'Anthropic', enabled: false, apiKey: '' },
  ])

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setLoading(true)
    setError('')
    setExtensionData(null)
    setOptimizedContent(null)

    try {
      if (!file.name.endsWith('.zip')) {
        throw new Error('Please upload a .zip file containing your Chrome extension')
      }

      const arrayBuffer = await file.arrayBuffer()
      const zip = await JSZip.loadAsync(arrayBuffer)
      
      // Try to find manifest.json
      let manifestFile = zip.file('manifest.json')
      
      // If not in root, search in subdirectories
      if (!manifestFile) {
        const files = Object.keys(zip.files)
        const manifestPath = files.find(f => f.endsWith('manifest.json') && !f.includes('__MACOSX'))
        if (manifestPath) {
          manifestFile = zip.file(manifestPath)
        }
      }

      if (!manifestFile) {
        throw new Error('manifest.json not found in the zip file. Please ensure your ZIP contains manifest.json')
      }

      const manifestContent = await manifestFile.async('string')
      const manifest = JSON.parse(manifestContent)

      // Extract extension data
      const data: ExtensionData = {
        name: manifest.name || 'Unknown Extension',
        version: manifest.version || '1.0',
        description: manifest.description || '',
        permissions: manifest.permissions || [],
        category: manifest.category,
        manifest,
        hasIcons: !!Object.keys(zip.files).filter(f => f.includes('icon') && (f.endsWith('.png') || f.endsWith('.jpg'))).length,
        hasScreenshots: !!Object.keys(zip.files).filter(f => f.includes('screenshot')).length,
        fileCount: Object.keys(zip.files).filter(f => !f.includes('__MACOSX')).length,
      }

      setExtensionData(data)
    } catch (err: any) {
      setError(`Failed to parse extension: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleManifestUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setLoading(true)
    setError('')
    setExtensionData(null)
    setOptimizedContent(null)

    try {
      if (!file.name.endsWith('.json')) {
        throw new Error('Please upload a manifest.json file')
      }

      const text = await file.text()
      const manifest = JSON.parse(text)

      // Extract extension data
      const data: ExtensionData = {
        name: manifest.name || 'Unknown Extension',
        version: manifest.version || '1.0',
        description: manifest.description || '',
        permissions: manifest.permissions || [],
        category: manifest.category,
        manifest,
        hasIcons: false,
        hasScreenshots: false,
        fileCount: 1,
      }

      setExtensionData(data)
    } catch (err: any) {
      setError(`Failed to parse manifest.json: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleFilesUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return

    setLoading(true)
    setError('')
    setExtensionData(null)
    setOptimizedContent(null)

    try {
      // Find manifest.json
      let manifestFile: File | null = null
      let iconCount = 0
      let screenshotCount = 0

      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        if (file.name === 'manifest.json') {
          manifestFile = file
        }
        if (file.name.includes('icon') && (file.name.endsWith('.png') || file.name.endsWith('.jpg'))) {
          iconCount++
        }
        if (file.name.includes('screenshot')) {
          screenshotCount++
        }
      }

      if (!manifestFile) {
        throw new Error('manifest.json not found in selected files. Please include manifest.json')
      }

      const text = await manifestFile.text()
      const manifest = JSON.parse(text)

      // Extract extension data
      const data: ExtensionData = {
        name: manifest.name || 'Unknown Extension',
        version: manifest.version || '1.0',
        description: manifest.description || '',
        permissions: manifest.permissions || [],
        category: manifest.category,
        manifest,
        hasIcons: iconCount > 0,
        hasScreenshots: screenshotCount > 0,
        fileCount: files.length,
      }

      setExtensionData(data)
    } catch (err: any) {
      setError(`Failed to parse files: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const generateOptimizedContent = async () => {
    if (!extensionData) return

    const activeProvider = providers.find(p => p.enabled && p.apiKey)
    if (!activeProvider) {
      setError('Please configure at least one AI provider in Settings')
      return
    }

    setAnalyzing(true)
    setError('')

    const prompt = `You are a Chrome Web Store SEO/ASO expert. Analyze this Chrome extension and generate highly optimized content for maximum visibility and conversion on the Chrome Web Store.

EXTENSION DATA:
Name: ${extensionData.name}
Current Description: ${extensionData.description}
Permissions: ${extensionData.permissions.join(', ')}
Category: ${extensionData.category || 'Not specified'}

TASK:
Generate optimized content following Chrome Web Store best practices for SEO/ASO. Your response MUST be in this EXACT JSON format (no markdown, no code blocks, just valid JSON):

{
  "title": "Optimized title (max 45 characters, keyword-rich, compelling)",
  "shortDescription": "Short description (max 132 characters, includes main benefit and keywords)",
  "detailedDescription": "Detailed description (2-3 paragraphs, 500-1000 words, keyword-rich, benefit-focused, includes features, use cases, and call-to-action)",
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "tagline": "Catchy one-liner (max 80 characters)",
  "features": ["Feature 1", "Feature 2", "Feature 3", "Feature 4", "Feature 5"],
  "benefits": ["Benefit 1", "Benefit 2", "Benefit 3"],
  "targetAudience": "Primary target audience description",
  "useCases": ["Use case 1", "Use case 2", "Use case 3"],
  "seoScore": 85,
  "improvements": ["Improvement suggestion 1", "Improvement suggestion 2", "Improvement suggestion 3"],
  "competitorAnalysis": "Brief analysis of competitive positioning and differentiation strategy"
}

CHROME WEB STORE SEO BEST PRACTICES:
1. Title: Include primary keyword, be specific, max 45 chars
2. Short description: Hook + benefit + keyword, max 132 chars
3. Detailed description: Start with benefits, include features, use keywords naturally, add social proof, end with CTA
4. Keywords: Research-based, high-volume, relevant terms
5. Focus on user benefits over features
6. Include numbers and specifics where possible
7. Address pain points directly
8. Use action-oriented language

Return ONLY valid JSON, no other text.`

    try {
      const response = await fetch('/api/llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: activeProvider.id,
          apiKey: activeProvider.apiKey,
          prompt,
        }),
      })

      const data = await response.json()

      if (data.error) {
        throw new Error(data.error)
      }

      // Parse the JSON response
      let jsonContent = data.response.trim()
      
      // Remove markdown code blocks if present
      jsonContent = jsonContent.replace(/```json\n?/g, '').replace(/```\n?/g, '')
      
      // Try to find JSON in the response
      const jsonMatch = jsonContent.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        jsonContent = jsonMatch[0]
      }

      const optimized = JSON.parse(jsonContent)
      setOptimizedContent(optimized)
    } catch (err: any) {
      console.error('Optimization error:', err)
      setError(`Failed to generate optimized content: ${err.message}`)
    } finally {
      setAnalyzing(false)
    }
  }

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text)
    setCopied({ ...copied, [key]: true })
    setTimeout(() => {
      setCopied({ ...copied, [key]: false })
    }, 2000)
  }

  const exportOptimizedContent = () => {
    if (!optimizedContent) return

    const content = `
# Chrome Extension SEO/ASO Optimized Content

## Optimized Title
${optimizedContent.title}

## Short Description (132 chars max)
${optimizedContent.shortDescription}

## Tagline
${optimizedContent.tagline}

## Detailed Description
${optimizedContent.detailedDescription}

## Keywords
${optimizedContent.keywords.join(', ')}

## Key Features
${optimizedContent.features.map((f, i) => `${i + 1}. ${f}`).join('\n')}

## Benefits
${optimizedContent.benefits.map((b, i) => `${i + 1}. ${b}`).join('\n')}

## Target Audience
${optimizedContent.targetAudience}

## Use Cases
${optimizedContent.useCases.map((u, i) => `${i + 1}. ${u}`).join('\n')}

## SEO Score
${optimizedContent.seoScore}/100

## Recommended Improvements
${optimizedContent.improvements.map((imp, i) => `${i + 1}. ${imp}`).join('\n')}

## Competitive Positioning
${optimizedContent.competitorAnalysis}

---
Generated by Chrome Extension SEO Optimizer
`

    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${extensionData?.name || 'extension'}-seo-optimized.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-sm border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 chrome-badge rounded-lg flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold gradient-text">
                  Chrome Extension SEO Optimizer
                </h1>
                <p className="text-sm text-gray-600">
                  AI-Powered ASO for Chrome Web Store
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowSettings(true)}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2 font-medium transition-colors"
            >
              <Settings className="w-4 h-4" />
              Settings
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Upload Section */}
        {!extensionData && (
          <div className="bg-white rounded-xl shadow-lg p-8 mb-6">
            <div className="text-center mb-6">
              <div className="w-20 h-20 chrome-badge rounded-full flex items-center justify-center mx-auto mb-4">
                <Upload className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Upload Your Chrome Extension
              </h2>
              <p className="text-gray-600 mb-6">
                Choose how you want to upload your extension files
              </p>

              {/* Upload Mode Tabs */}
              <div className="flex justify-center gap-2 mb-6">
                <button
                  onClick={() => setUploadMode('zip')}
                  className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                    uploadMode === 'zip'
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  📦 ZIP File
                </button>
                <button
                  onClick={() => setUploadMode('manifest')}
                  className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                    uploadMode === 'manifest'
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  📄 manifest.json Only
                </button>
                <button
                  onClick={() => setUploadMode('files')}
                  className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                    uploadMode === 'files'
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  📁 Multiple Files
                </button>
              </div>

              {/* Upload Instructions */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-left max-w-2xl mx-auto">
                {uploadMode === 'zip' && (
                  <div>
                    <h3 className="font-semibold text-blue-900 mb-2">Upload ZIP File</h3>
                    <p className="text-sm text-blue-800">
                      Upload the complete .zip package of your Chrome extension. The ZIP should contain:
                    </p>
                    <ul className="text-sm text-blue-800 mt-2 space-y-1 ml-4">
                      <li>• manifest.json (required)</li>
                      <li>• Extension files (.js, .html, .css)</li>
                      <li>• Icons and images (optional)</li>
                    </ul>
                  </div>
                )}
                {uploadMode === 'manifest' && (
                  <div>
                    <h3 className="font-semibold text-blue-900 mb-2">Upload manifest.json Only</h3>
                    <p className="text-sm text-blue-800">
                      Upload just the manifest.json file. This is enough to generate optimized content,
                      though some features (like icon/screenshot detection) won't be available.
                    </p>
                  </div>
                )}
                {uploadMode === 'files' && (
                  <div>
                    <h3 className="font-semibold text-blue-900 mb-2">Upload Multiple Files</h3>
                    <p className="text-sm text-blue-800">
                      Select multiple files from your extension folder. Make sure to include:
                    </p>
                    <ul className="text-sm text-blue-800 mt-2 space-y-1 ml-4">
                      <li>• manifest.json (required)</li>
                      <li>• Icons (optional, for better analysis)</li>
                      <li>• Other extension files (optional)</li>
                    </ul>
                  </div>
                )}
              </div>

              {/* Hidden File Inputs */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".zip"
                onChange={handleFileUpload}
                className="hidden"
              />
              <input
                ref={manifestInputRef}
                type="file"
                accept=".json"
                onChange={handleManifestUpload}
                className="hidden"
              />
              <input
                ref={filesInputRef}
                type="file"
                multiple
                onChange={handleFilesUpload}
                className="hidden"
              />

              {/* Upload Button */}
              {uploadMode === 'zip' && (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loading}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 flex items-center gap-2 mx-auto transition-colors disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Analyzing ZIP...
                    </>
                  ) : (
                    <>
                      <Upload className="w-5 h-5" />
                      Upload Extension ZIP
                    </>
                  )}
                </button>
              )}

              {uploadMode === 'manifest' && (
                <button
                  onClick={() => manifestInputRef.current?.click()}
                  disabled={loading}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 flex items-center gap-2 mx-auto transition-colors disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Reading manifest...
                    </>
                  ) : (
                    <>
                      <FileText className="w-5 h-5" />
                      Upload manifest.json
                    </>
                  )}
                </button>
              )}

              {uploadMode === 'files' && (
                <button
                  onClick={() => filesInputRef.current?.click()}
                  disabled={loading}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 flex items-center gap-2 mx-auto transition-colors disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing files...
                    </>
                  ) : (
                    <>
                      <Upload className="w-5 h-5" />
                      Select Extension Files
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
              <div className="p-4 bg-blue-50 rounded-lg">
                <Search className="w-6 h-6 text-blue-600 mb-2" />
                <h3 className="font-semibold text-gray-900 mb-1">SEO Optimized</h3>
                <p className="text-sm text-gray-600">
                  Keyword-rich titles and descriptions for better ranking
                </p>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg">
                <Target className="w-6 h-6 text-purple-600 mb-2" />
                <h3 className="font-semibold text-gray-900 mb-1">ASO Enhanced</h3>
                <p className="text-sm text-gray-600">
                  App Store Optimization for maximum visibility
                </p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <TrendingUp className="w-6 h-6 text-green-600 mb-2" />
                <h3 className="font-semibold text-gray-900 mb-1">Higher Rankings</h3>
                <p className="text-sm text-gray-600">
                  Improve discovery and installation rates
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-900">Error</p>
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Extension Info */}
        {extensionData && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  {extensionData.name}
                </h2>
                <p className="text-gray-600">Version {extensionData.version}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={generateOptimizedContent}
                  disabled={analyzing}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Optimizing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      Generate SEO Content
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <FileText className="w-5 h-5 text-gray-600 mb-2" />
                <div className="text-sm text-gray-600">Files</div>
                <div className="text-2xl font-bold text-gray-900">
                  {extensionData.fileCount}
                </div>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <Award className="w-5 h-5 text-gray-600 mb-2" />
                <div className="text-sm text-gray-600">Permissions</div>
                <div className="text-2xl font-bold text-gray-900">
                  {extensionData.permissions.length}
                </div>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <CheckCircle className={`w-5 h-5 mb-2 ${extensionData.hasIcons ? 'text-green-600' : 'text-gray-400'}`} />
                <div className="text-sm text-gray-600">Icons</div>
                <div className="text-lg font-semibold text-gray-900">
                  {extensionData.hasIcons ? 'Included' : 'Missing'}
                </div>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <CheckCircle className={`w-5 h-5 mb-2 ${extensionData.hasScreenshots ? 'text-green-600' : 'text-gray-400'}`} />
                <div className="text-sm text-gray-600">Screenshots</div>
                <div className="text-lg font-semibold text-gray-900">
                  {extensionData.hasScreenshots ? 'Included' : 'Missing'}
                </div>
              </div>
            </div>

            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-2">Current Description</h3>
              <p className="text-gray-700 text-sm">
                {extensionData.description || 'No description provided'}
              </p>
            </div>
          </div>
        )}

        {/* Optimized Content */}
        {optimizedContent && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                    <Award className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      SEO Score: {optimizedContent.seoScore}/100
                    </h2>
                    <p className="text-gray-600">
                      {optimizedContent.seoScore >= 80
                        ? 'Excellent! Ready to publish'
                        : optimizedContent.seoScore >= 60
                        ? 'Good, with room for improvement'
                        : 'Needs optimization'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={exportOptimizedContent}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2 font-medium transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Export Content
                </button>
              </div>

              {/* Progress Bar */}
              <div className="mb-6">
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span>SEO Optimization Level</span>
                  <span>{optimizedContent.seoScore}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all ${
                      optimizedContent.seoScore >= 80
                        ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                        : optimizedContent.seoScore >= 60
                        ? 'bg-gradient-to-r from-yellow-500 to-orange-500'
                        : 'bg-gradient-to-r from-red-500 to-pink-500'
                    }`}
                    style={{ width: `${optimizedContent.seoScore}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Title */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-600" />
                  Optimized Title
                </h3>
                <button
                  onClick={() => copyToClipboard(optimizedContent.title, 'title')}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  {copied.title ? (
                    <Check className="w-4 h-4 text-green-600" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-600" />
                  )}
                </button>
              </div>
              <p className="text-gray-900 font-medium text-lg mb-2">
                {optimizedContent.title}
              </p>
              <p className="text-sm text-gray-500">
                {optimizedContent.title.length} characters (max 45)
              </p>
            </div>

            {/* Tagline */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold text-gray-900">Tagline</h3>
                <button
                  onClick={() => copyToClipboard(optimizedContent.tagline, 'tagline')}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  {copied.tagline ? (
                    <Check className="w-4 h-4 text-green-600" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-600" />
                  )}
                </button>
              </div>
              <p className="text-gray-700 italic">"{optimizedContent.tagline}"</p>
            </div>

            {/* Short Description */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold text-gray-900">
                  Short Description (Chrome Web Store)
                </h3>
                <button
                  onClick={() => copyToClipboard(optimizedContent.shortDescription, 'short')}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  {copied.short ? (
                    <Check className="w-4 h-4 text-green-600" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-600" />
                  )}
                </button>
              </div>
              <p className="text-gray-700 mb-2">{optimizedContent.shortDescription}</p>
              <p className="text-sm text-gray-500">
                {optimizedContent.shortDescription.length} characters (max 132)
              </p>
            </div>

            {/* Detailed Description */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold text-gray-900">
                  Detailed Description
                </h3>
                <button
                  onClick={() => copyToClipboard(optimizedContent.detailedDescription, 'detailed')}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  {copied.detailed ? (
                    <Check className="w-4 h-4 text-green-600" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-600" />
                  )}
                </button>
              </div>
              <div className="prose max-w-none">
                <p className="text-gray-700 whitespace-pre-wrap">
                  {optimizedContent.detailedDescription}
                </p>
              </div>
              <p className="text-sm text-gray-500 mt-4">
                {optimizedContent.detailedDescription.length} characters
              </p>
            </div>

            {/* Keywords */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Search className="w-5 h-5 text-blue-600" />
                  SEO Keywords
                </h3>
                <button
                  onClick={() => copyToClipboard(optimizedContent.keywords.join(', '), 'keywords')}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  {copied.keywords ? (
                    <Check className="w-4 h-4 text-green-600" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-600" />
                  )}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {optimizedContent.keywords.map((keyword, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>

            {/* Features */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                Key Features
              </h3>
              <ul className="space-y-2">
                {optimizedContent.features.map((feature, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Benefits */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Benefits</h3>
              <ul className="space-y-2">
                {optimizedContent.benefits.map((benefit, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Target className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Target Audience */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                Target Audience
              </h3>
              <p className="text-gray-700">{optimizedContent.targetAudience}</p>
            </div>

            {/* Use Cases */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Use Cases</h3>
              <ul className="space-y-2">
                {optimizedContent.useCases.map((useCase, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Zap className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">{useCase}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Improvements */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-yellow-600" />
                Recommended Improvements
              </h3>
              <ul className="space-y-2">
                {optimizedContent.improvements.map((improvement, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">{improvement}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Competitor Analysis */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                Competitive Positioning
              </h3>
              <p className="text-gray-700 whitespace-pre-wrap">
                {optimizedContent.competitorAnalysis}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">AI Provider Settings</h2>
              <button
                onClick={() => setShowSettings(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl font-bold"
              >
                ×
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  Configure at least one AI provider to generate optimized content. Your API keys
                  are stored locally and never sent to our servers.
                </p>
              </div>

              {providers.map((provider) => (
                <div
                  key={provider.id}
                  className={`border-2 rounded-lg p-5 ${
                    provider.enabled
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={provider.enabled}
                          onChange={() =>
                            setProviders(
                              providers.map((p) =>
                                p.id === provider.id ? { ...p, enabled: !p.enabled } : p
                              )
                            )
                          }
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {provider.name}
                      </h3>
                    </div>
                    {provider.apiKey && provider.enabled && (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    )}
                  </div>

                  {provider.enabled && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        API Key
                      </label>
                      <input
                        type="password"
                        value={provider.apiKey}
                        onChange={(e) =>
                          setProviders(
                            providers.map((p) =>
                              p.id === provider.id
                                ? { ...p, apiKey: e.target.value }
                                : p
                            )
                          )
                        }
                        placeholder="Enter your API key"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Get your free API key from{' '}
                        {provider.id === 'groq' && 'console.groq.com'}
                        {provider.id === 'google' && 'aistudio.google.com'}
                        {provider.id === 'openai' && 'platform.openai.com'}
                        {provider.id === 'anthropic' && 'console.anthropic.com'}
                      </p>
                    </div>
                  )}
                </div>
              ))}

              <button
                onClick={() => setShowSettings(false)}
                className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
