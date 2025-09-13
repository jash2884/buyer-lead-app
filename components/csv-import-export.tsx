"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Download, Upload, FileText, AlertCircle, CheckCircle, Info } from "lucide-react"
import { useRouter } from "next/navigation"

export default function CsvImportExport() {
  const router = useRouter()
  const [isExporting, setIsExporting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importResult, setImportResult] = useState<{
    success: boolean
    imported?: number
    errors?: string[]
  } | null>(null)

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const response = await fetch("/api/buyers/export")
      if (!response.ok) {
        throw new Error("Export failed")
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `buyers-export-${new Date().toISOString().split("T")[0]}.csv`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error("Export error:", error)
      alert("Failed to export buyers. Please try again.")
    } finally {
      setIsExporting(false)
    }
  }

  const handleImport = async () => {
    if (!importFile) return

    setIsImporting(true)
    setImportResult(null)

    try {
      const formData = new FormData()
      formData.append("file", importFile)

      const response = await fetch("/api/buyers/import", {
        method: "POST",
        body: formData,
      })

      const result = await response.json()

      if (response.ok) {
        setImportResult(result)
        if (result.success && result.imported > 0) {
          // Refresh the page to show new buyers
          setTimeout(() => {
            router.refresh()
          }, 2000)
        }
      } else {
        setImportResult({
          success: false,
          errors: [result.error || "Import failed"],
        })
      }
    } catch (error) {
      console.error("Import error:", error)
      setImportResult({
        success: false,
        errors: ["Network error. Please try again."],
      })
    } finally {
      setIsImporting(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    setImportFile(file || null)
    setImportResult(null)
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Export Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Download className="h-5 w-5" />
            <span>Export Buyers</span>
          </CardTitle>
          <CardDescription>Download all your buyer data as a CSV file</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start space-x-3">
            <Info className="h-4 w-4 text-blue-500 mt-0.5" />
            <div className="text-sm text-muted-foreground">
              <p>The exported CSV will include all buyer information including:</p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Contact information</li>
                <li>Property preferences</li>
                <li>Status and timeline</li>
                <li>Notes and additional details</li>
              </ul>
            </div>
          </div>
          <Button onClick={handleExport} disabled={isExporting} className="w-full">
            {isExporting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Export to CSV
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Import Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Upload className="h-5 w-5" />
            <span>Import Buyers</span>
          </CardTitle>
          <CardDescription>Upload a CSV file to import buyer data</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="csv-file">Select CSV File</Label>
            <Input id="csv-file" type="file" accept=".csv" onChange={handleFileChange} disabled={isImporting} />
          </div>

          {importFile && (
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <FileText className="h-4 w-4" />
              <span>{importFile.name}</span>
              <span>({(importFile.size / 1024).toFixed(1)} KB)</span>
            </div>
          )}

          <div className="flex items-start space-x-3">
            <Info className="h-4 w-4 text-blue-500 mt-0.5" />
            <div className="text-sm text-muted-foreground">
              <p>CSV Requirements:</p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Required columns: First Name, Last Name, Email</li>
                <li>Optional columns: Phone, Address, Budget, Preferences, etc.</li>
                <li>Use semicolons (;) to separate multiple preferred areas</li>
                <li>Budget values should be numbers without currency symbols</li>
              </ul>
            </div>
          </div>

          <Button onClick={handleImport} disabled={!importFile || isImporting} className="w-full">
            {isImporting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Importing...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Import CSV
              </>
            )}
          </Button>

          {/* Import Progress */}
          {isImporting && (
            <div className="space-y-2">
              <Progress value={50} className="w-full" />
              <p className="text-sm text-muted-foreground text-center">Processing your CSV file...</p>
            </div>
          )}

          {/* Import Results */}
          {importResult && (
            <Alert className={importResult.success ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
              <div className="flex items-start space-x-2">
                {importResult.success ? (
                  <CheckCircle className="h-4 w-4 text-green-600 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-600 mt-0.5" />
                )}
                <div className="flex-1">
                  <AlertDescription>
                    {importResult.success ? (
                      <div>
                        <p className="font-medium text-green-800">Import Successful!</p>
                        <p className="text-green-700">
                          {importResult.imported} buyer{importResult.imported !== 1 ? "s" : ""} imported successfully.
                        </p>
                        {importResult.errors && importResult.errors.length > 0 && (
                          <div className="mt-2">
                            <p className="text-yellow-700 font-medium">Warnings:</p>
                            <ul className="list-disc list-inside text-yellow-600 text-sm">
                              {importResult.errors.map((error, index) => (
                                <li key={index}>{error}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <p className="font-medium text-red-800">Import Failed</p>
                        {importResult.errors && (
                          <ul className="list-disc list-inside text-red-700 text-sm mt-1">
                            {importResult.errors.map((error, index) => (
                              <li key={index}>{error}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </AlertDescription>
                </div>
              </div>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
