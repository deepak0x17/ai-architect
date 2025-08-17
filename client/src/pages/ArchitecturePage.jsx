import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useGenerateArchitectureMutation } from "../slices/architectureApiSlice";
import {
  CheckCircle,
  AlertCircle,
  Loader,
  Download,
  RefreshCw,
  FileArchive,
  Shield,
  Layers,
  Server,
  Eye,
  EyeOff,
} from "lucide-react";

const ArchitecturePage = () => {
  const dispatch = useDispatch();
  const { messages, requirementsComplete } = useSelector(
    (state) => state.chatHistory
  );

  const [generateArchitecture, { isLoading, error }] =
    useGenerateArchitectureMutation();
  const [archResponse, setArchResponse] = useState(null);
  const [securityResponse, setSecurityResponse] = useState(null);
  const [generationStatus, setGenerationStatus] = useState("idle");
  const [showSecurityDetails, setShowSecurityDetails] = useState(true);
  const [selectedTab, setSelectedTab] = useState("overview");

  // Get the final analysis from the last message
  const getFinalAnalysis = () => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      if (message.sender === "bot") {
        console.log("Found final analysis:", {
          response: message.message.response,
          final_architecture: message.message.final_architecture,
          requirements_understood: message.message.requirements_understood,
        });
        return {
          response: message.message.response,
          final_architecture: message.message.final_architecture,
          requirements_understood: message.message.requirements_understood,
        };
      }
    }
    console.log("No final analysis found");
    return null;
  };

  const handleGenerateArchitecture = async () => {
    const finalAnalysis = getFinalAnalysis();

    if (!finalAnalysis) {
      alert(
        "No final analysis found. Please complete the requirements gathering first."
      );
      return;
    }

    setGenerationStatus("generating");

    try {
      const response = await generateArchitecture({
        chat_analysis_res: JSON.stringify(finalAnalysis),
        user_request:
          "Generate a comprehensive secure architecture based on the gathered requirements.",
        prev_res_id: null,
      }).unwrap();

      setArchResponse(response.architecture_response);
      setSecurityResponse(response.security_response);
      setGenerationStatus("success");
    } catch (err) {
      console.error("Architecture generation failed:", err);
      setGenerationStatus("error");
    }
  };

  const handleRegenerateArchitecture = async () => {
    const finalAnalysis = getFinalAnalysis();

    if (!finalAnalysis) return;

    setGenerationStatus("generating");

    try {
      const response = await generateArchitecture({
        chat_analysis_res: JSON.stringify(finalAnalysis),
        user_request:
          "Regenerate the architecture with improved security considerations.",
        prev_res_id: archResponse?.arch_id || null,
      }).unwrap();

      setArchResponse(response.architecture_response);
      setSecurityResponse(response.security_response);
      setGenerationStatus("success");
    } catch (err) {
      console.error("Architecture regeneration failed:", err);
      setGenerationStatus("error");
    }
  };

  const downloadArchitecture = () => {
    if (!archResponse) return;

    const data = {
      architecture: archResponse,
      security_assessment: securityResponse,
      generated_at: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `architecture_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const renderStatusPanel = () => (
    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          {requirementsComplete ? (
            <>
              <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-full">
                <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <h3 className="font-semibold text-emerald-700 dark:text-emerald-300">
                  Requirements Complete
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Ready to generate architecture
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-full">
                <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h3 className="font-semibold text-amber-700 dark:text-amber-300">
                  Requirements Incomplete
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Complete the chat conversation first
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex space-x-3">
          {archResponse && (
            <>
              <button
                onClick={handleRegenerateArchitecture}
                disabled={generationStatus === "generating"}
                className="flex items-center space-x-2 px-4 py-2 bg-slate-600 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-xl transition-colors disabled:opacity-50 shadow-sm"
              >
                {generationStatus === "generating" ? (
                  <Loader className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                <span className="text-sm font-medium">Regenerate</span>
              </button>

              <button
                onClick={downloadArchitecture}
                className="flex items-center space-x-2 px-4 py-2 bg-emerald-600 dark:bg-emerald-700 hover:bg-emerald-700 dark:hover:bg-emerald-600 text-white rounded-xl transition-colors shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span className="text-sm font-medium">Download</span>
              </button>
            </>
          )}

          <button
            onClick={handleGenerateArchitecture}
            disabled={
              !requirementsComplete || generationStatus === "generating"
            }
            className="flex items-center space-x-2 px-6 py-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            {generationStatus === "generating" ? (
              <Loader className="w-4 h-4 animate-spin" />
            ) : (
              <Layers className="w-4 h-4" />
            )}
            <span className="text-sm font-medium">
              {generationStatus === "generating"
                ? "Generating..."
                : "Generate Architecture"}
            </span>
          </button>
        </div>
      </div>

      {/* Generation Progress */}
      {generationStatus === "generating" && (
        <div className="mt-6">
          <div className="bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
            <div className="bg-slate-800 dark:bg-slate-600 h-full rounded-full animate-pulse w-3/4 transition-all duration-1000" />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
            Generating secure architecture and security assessment...
          </p>
        </div>
      )}

      {/* Error Display */}
      {generationStatus === "error" && (
        <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
          <p className="text-red-700 dark:text-red-300 font-medium">
            Failed to generate architecture. Please try again or check the
            requirements.
          </p>
          {error && (
            <p className="text-sm text-red-600 dark:text-red-400 mt-1">
              {error.message}
            </p>
          )}
        </div>
      )}
    </div>
  );

  const renderTabButton = (tab, label, icon) => (
    <button
      onClick={() => setSelectedTab(tab)}
      className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium ${
        selectedTab === tab
          ? "bg-slate-800 dark:bg-slate-600 text-white shadow-sm"
          : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-slate-200"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  const renderArchitectureResults = () => {
    if (!archResponse || generationStatus !== "success") return null;

    return (
      <div className="space-y-6">
        {/* Tab Navigation */}
        <div className="flex space-x-2 border-b border-slate-200 dark:border-slate-700 pb-4">
          {renderTabButton(
            "overview",
            "Overview",
            <Layers className="w-4 h-4" />
          )}
          {renderTabButton(
            "diagram",
            "Diagram",
            <FileArchive className="w-4 h-4" />
          )}
          {renderTabButton(
            "components",
            "Components",
            <Server className="w-4 h-4" />
          )}
          {renderTabButton(
            "security",
            "Security",
            <Shield className="w-4 h-4" />
          )}
        </div>

        {/* Tab Content */}
        {selectedTab === "overview" && (
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <h2 className="text-xl font-bold mb-4 text-slate-800 dark:text-slate-200">
              Architecture Overview
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg">
                <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
                  Title
                </h3>
                <p className="text-slate-600 dark:text-slate-400">
                  {archResponse.title}
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg">
                <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
                  Provider
                </h3>
                <p className="text-slate-600 dark:text-slate-400 uppercase font-medium">
                  {archResponse.architecture_design?.provider}
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg">
                <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
                  Clusters
                </h3>
                <p className="text-slate-600 dark:text-slate-400">
                  {archResponse.architecture_design?.cluster?.length || 0}{" "}
                  clusters
                </p>
              </div>
            </div>
          </div>
        )}

        {selectedTab === "diagram" && (
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <h2 className="text-xl font-bold mb-4 text-slate-800 dark:text-slate-200">
              Architecture Diagram
            </h2>
            <div className="bg-slate-100 dark:bg-slate-700 rounded-xl p-4 flex items-center justify-center">
              <img
                src={`http://localhost:8000/images/${archResponse.image_url}.png`}
                alt="Architecture Diagram"
                className="max-w-full h-auto rounded-lg shadow-sm border border-slate-200 dark:border-slate-600"
                style={{ maxHeight: "600px" }}
              />
            </div>
          </div>
        )}

        {selectedTab === "components" && (
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <h2 className="text-xl font-bold mb-4 text-slate-800 dark:text-slate-200">
              Architecture Components
            </h2>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {archResponse.architecture_design?.cluster?.map(
                (cluster, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg"
                  >
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-3">
                      {cluster.name}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {(
                        cluster.aws_components ||
                        cluster.azure_components ||
                        cluster.gcp_components ||
                        []
                      ).map((component, compIdx) => (
                        <div
                          key={compIdx}
                          className="bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-600"
                        >
                          <span className="text-sm text-slate-600 dark:text-slate-400">
                            {component.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {selectedTab === "security" && securityResponse && (
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">
                Security Assessment
              </h2>
              <button
                onClick={() => setShowSecurityDetails(!showSecurityDetails)}
                className="flex items-center space-x-2 px-3 py-1 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg transition-colors"
              >
                {showSecurityDetails ? (
                  <EyeOff className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                ) : (
                  <Eye className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                )}
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  {showSecurityDetails ? "Hide" : "Show"} Details
                </span>
              </button>
            </div>

            {showSecurityDetails && (
              <div
                className="prose prose-slate dark:prose-invert max-w-none text-sm"
                dangerouslySetInnerHTML={{ __html: securityResponse }}
                style={{
                  maxHeight: "600px",
                  overflowY: "auto",
                  padding: "1rem",
                  background: "rgb(248 250 252 / 0.5)",
                  borderRadius: "0.75rem",
                  border: "1px solid rgb(226 232 240)",
                }}
              />
            )}
          </div>
        )}
      </div>
    );
  };

  const renderRequirementsSummary = () => {
    if (archResponse || !requirementsComplete) return null;

    const finalAnalysis = getFinalAnalysis();

    return (
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
        <h2 className="text-xl font-bold mb-4 text-slate-800 dark:text-slate-200">
          Requirements Summary
        </h2>
        <p className="text-slate-600 dark:text-slate-400 mb-6">
          Based on your conversation, here's what we understand:
        </p>

        {finalAnalysis?.requirements_understood ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(finalAnalysis.requirements_understood).map(
              ([key, value]) => (
                <div
                  key={key}
                  className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg"
                >
                  <h4 className="font-semibold text-slate-800 dark:text-slate-200 capitalize mb-2">
                    {key.replace(/_/g, " ")}
                  </h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {value}
                  </p>
                </div>
              )
            )}
          </div>
        ) : (
          <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg text-center">
            <p className="text-slate-500 dark:text-slate-400">
              No requirements summary available.
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 text-slate-800 dark:text-slate-200">
            Architecture Generation
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Generate and review your secure cloud architecture
          </p>
        </div>

        {/* Status Panel */}
        {renderStatusPanel()}

        <div className="mt-8">
          {/* Architecture Results */}
          {renderArchitectureResults()}

          {/* Requirements Summary */}
          {renderRequirementsSummary()}
        </div>
      </div>

      <style jsx>{`
        .prose table {
          width: 100%;
          border-collapse: collapse;
          margin: 1rem 0;
        }
        .prose th,
        .prose td {
          border: 1px solid rgb(203 213 225);
          padding: 0.5rem;
          text-align: left;
        }
        .prose th {
          background-color: rgb(248 250 252);
          font-weight: 600;
        }
        .prose tr:nth-child(even) {
          background-color: rgb(248 250 252 / 0.5);
        }
        .dark .prose th,
        .dark .prose td {
          border-color: rgb(71 85 105);
        }
        .dark .prose th {
          background-color: rgb(51 65 85);
        }
        .dark .prose tr:nth-child(even) {
          background-color: rgb(51 65 85 / 0.3);
        }
        .prose code {
          background-color: rgb(226 232 240);
          padding: 0.2rem 0.4rem;
          border-radius: 0.25rem;
          font-size: 0.875rem;
        }
        .dark .prose code {
          background-color: rgb(71 85 105);
        }
        .prose ul,
        .prose ol {
          padding-left: 1.5rem;
        }
        .prose li {
          margin: 0.5rem 0;
        }
      `}</style>
    </div>
  );
};

export default ArchitecturePage;
