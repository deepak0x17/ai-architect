// src/pages/ArchitecturePage.jsx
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
  Image as ImageIcon,
  Code,
  Zap,
} from "lucide-react";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import Button from "../components/ui/Button";
import { LoadingSpinner } from "../components/ui/LoadingSpinner";
import { toast } from "react-toastify";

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
        return {
          response: message.message.response,
          final_architecture: message.message.final_architecture,
          requirements_understood: message.message.requirements_understood,
        };
      }
    }
    return null;
  };

  const handleGenerateArchitecture = async () => {
    const finalAnalysis = getFinalAnalysis();

    if (!finalAnalysis) {
      toast.error(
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
      toast.success("Architecture generated successfully!");
    } catch (err) {
      console.error("Architecture generation failed:", err);
      setGenerationStatus("error");
      toast.error("Failed to generate architecture. Please try again.");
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
      toast.success("Architecture regenerated successfully!");
    } catch (err) {
      console.error("Architecture regeneration failed:", err);
      setGenerationStatus("error");
      toast.error("Failed to regenerate architecture. Please try again.");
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

    toast.success("Architecture downloaded successfully!");
  };

  const renderStatusPanel = () => (
    <Card className="p-6 shadow-lg hover:shadow-xl transition-all duration-300">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-4">
          {requirementsComplete ? (
            <>
              <div className="p-3 bg-accent/10 rounded-full">
                <CheckCircle className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h3 className="font-bold text-accent text-lg">
                  Requirements Complete
                </h3>
                <p className="text-textMuted">
                  Ready to generate your secure architecture
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-full">
                <AlertCircle className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div>
                <h3 className="font-bold text-yellow-700 dark:text-yellow-300 text-lg">
                  Requirements Incomplete
                </h3>
                <p className="text-textMuted">
                  Complete the chat conversation first to gather requirements
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          {archResponse && (
            <>
              <Button
                onClick={handleRegenerateArchitecture}
                disabled={generationStatus === "generating"}
                variant="secondary"
                icon={generationStatus === "generating" ? Loader : RefreshCw}
                loading={generationStatus === "generating"}
              >
                Regenerate
              </Button>

              <Button
                onClick={downloadArchitecture}
                variant="accent"
                icon={Download}
              >
                Download
              </Button>
            </>
          )}

          <Button
            onClick={handleGenerateArchitecture}
            disabled={
              !requirementsComplete || generationStatus === "generating"
            }
            variant="primary"
            size="lg"
            icon={generationStatus === "generating" ? Loader : Layers}
            loading={generationStatus === "generating"}
            className="shadow-lg hover:shadow-xl"
          >
            {generationStatus === "generating"
              ? "Generating..."
              : "Generate Architecture"}
          </Button>
        </div>
      </div>

      {/* Generation Progress */}
      {generationStatus === "generating" && (
        <div className="mt-6 animate-fade-in">
          <div className="bg-surface border border-border rounded-full h-3 overflow-hidden">
            <div className="bg-gradient-to-r from-accent to-secondary h-full rounded-full animate-pulse w-3/4 transition-all duration-1000" />
          </div>
          <p className="text-textMuted mt-3 text-center">
            🔄 Generating secure architecture and security assessment...
          </p>
        </div>
      )}

      {/* Error Display */}
      {generationStatus === "error" && (
        <Card className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800">
          <div className="flex items-center space-x-3">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" />
            <div>
              <p className="text-red-700 dark:text-red-300 font-medium">
                Failed to generate architecture
              </p>
              {error && (
                <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                  {error.message ||
                    "Please try again or check the requirements."}
                </p>
              )}
            </div>
          </div>
        </Card>
      )}
    </Card>
  );

  const tabs = [
    { id: "overview", label: "Overview", icon: Layers },
    { id: "diagram", label: "Diagram", icon: ImageIcon },
    { id: "components", label: "Components", icon: Server },
    { id: "security", label: "Security", icon: Shield },
  ];

  const renderTabButton = (tab) => (
    <button
      key={tab.id}
      onClick={() => setSelectedTab(tab.id)}
      className={`
        flex items-center space-x-2 px-4 py-3 rounded-xl font-medium text-sm
        transition-all duration-300 hover:scale-105 active:scale-95
        ${
          selectedTab === tab.id
            ? "bg-primary text-white shadow-lg"
            : "text-textSecondary hover:text-text hover:bg-surface"
        }
      `}
    >
      <tab.icon className="w-4 h-4" />
      <span>{tab.label}</span>
    </button>
  );

  const renderArchitectureResults = () => {
    if (!archResponse || generationStatus !== "success") return null;

    return (
      <div className="space-y-6 animate-fade-in">
        {/* Tab Navigation */}
        <Card className="p-2">
          <div className="flex flex-wrap gap-2">
            {tabs.map(renderTabButton)}
          </div>
        </Card>

        {/* Tab Content */}
        {selectedTab === "overview" && (
          <Card className="p-6 shadow-lg">
            <h2 className="text-2xl font-bold mb-6 text-text flex items-center">
              <Layers className="w-6 h-6 mr-3 text-accent" />
              Architecture Overview
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card className="p-4 bg-surface hover:bg-surfaceHover transition-colors">
                <h3 className="font-semibold text-text mb-2 flex items-center">
                  <FileArchive className="w-4 h-4 mr-2 text-accent" />
                  Title
                </h3>
                <p className="text-textSecondary">{archResponse.title}</p>
              </Card>

              <Card className="p-4 bg-surface hover:bg-surfaceHover transition-colors">
                <h3 className="font-semibold text-text mb-2 flex items-center">
                  <Zap className="w-4 h-4 mr-2 text-accent" />
                  Provider
                </h3>
                <Badge variant="accent" className="uppercase font-medium">
                  {archResponse.architecture_design?.provider}
                </Badge>
              </Card>

              <Card className="p-4 bg-surface hover:bg-surfaceHover transition-colors">
                <h3 className="font-semibold text-text mb-2 flex items-center">
                  <Server className="w-4 h-4 mr-2 text-accent" />
                  Clusters
                </h3>
                <p className="text-textSecondary">
                  {archResponse.architecture_design?.cluster?.length || 0}{" "}
                  clusters
                </p>
              </Card>
            </div>
          </Card>
        )}

        {selectedTab === "diagram" && (
          <Card className="p-6 shadow-lg">
            <h2 className="text-2xl font-bold mb-6 text-text flex items-center">
              <ImageIcon className="w-6 h-6 mr-3 text-accent" />
              Architecture Diagram
            </h2>
            <div className="bg-surface rounded-xl p-6 border border-border">
              <img
                src={`http://localhost:8000/images/${archResponse.image_url}.png`}
                alt="Architecture Diagram"
                className="max-w-full h-auto rounded-lg shadow-lg border border-border mx-auto"
                style={{ maxHeight: "600px" }}
                onError={(e) => {
                  e.target.style.display = "none";
                  e.target.nextSibling.style.display = "block";
                }}
              />
              <div
                className="hidden text-center py-12"
                style={{ display: "none" }}
              >
                <ImageIcon className="w-16 h-16 text-textMuted mx-auto mb-4" />
                <p className="text-textMuted">
                  Architecture diagram not available
                </p>
              </div>
            </div>
          </Card>
        )}

        {selectedTab === "components" && (
          <Card className="p-6 shadow-lg">
            <h2 className="text-2xl font-bold mb-6 text-text flex items-center">
              <Server className="w-6 h-6 mr-3 text-accent" />
              Architecture Components
            </h2>
            <div className="space-y-6 max-h-96 overflow-y-auto">
              {archResponse.architecture_design?.cluster?.map(
                (cluster, idx) => (
                  <Card
                    key={idx}
                    className="p-4 bg-surface hover:bg-surfaceHover transition-colors"
                  >
                    <h3 className="font-bold text-text mb-4 flex items-center">
                      <Code className="w-5 h-5 mr-2 text-accent" />
                      {cluster.name}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {(
                        cluster.aws_components ||
                        cluster.azure_components ||
                        cluster.gcp_components ||
                        []
                      ).map((component, compIdx) => (
                        <div
                          key={compIdx}
                          className="bg-background p-3 rounded-lg border border-border hover:border-borderHover transition-colors"
                        >
                          <span className="text-sm font-medium text-textSecondary">
                            {component.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>
                )
              )}

              {(!archResponse.architecture_design?.cluster ||
                archResponse.architecture_design.cluster.length === 0) && (
                <div className="text-center py-12">
                  <Server className="w-16 h-16 text-textMuted mx-auto mb-4" />
                  <p className="text-textMuted">No components available</p>
                </div>
              )}
            </div>
          </Card>
        )}

        {selectedTab === "security" && securityResponse && (
          <Card className="p-6 shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-text flex items-center">
                <Shield className="w-6 h-6 mr-3 text-accent" />
                Security Assessment
              </h2>
              <Button
                onClick={() => setShowSecurityDetails(!showSecurityDetails)}
                variant="ghost"
                size="sm"
                icon={showSecurityDetails ? EyeOff : Eye}
              >
                {showSecurityDetails ? "Hide" : "Show"} Details
              </Button>
            </div>

            {showSecurityDetails && (
              <Card className="p-6 bg-surface border border-border max-h-96 overflow-y-auto">
                <div
                  className="prose-custom prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: securityResponse }}
                />
              </Card>
            )}

            {!showSecurityDetails && (
              <div className="text-center py-12">
                <Shield className="w-16 h-16 text-textMuted mx-auto mb-4" />
                <p className="text-textMuted">
                  Click "Show Details" to view the security assessment
                </p>
              </div>
            )}
          </Card>
        )}
      </div>
    );
  };

  const renderRequirementsSummary = () => {
    if (archResponse || !requirementsComplete) return null;

    const finalAnalysis = getFinalAnalysis();

    return (
      <Card className="p-6 shadow-lg animate-fade-in">
        <h2 className="text-2xl font-bold mb-4 text-text flex items-center">
          <CheckCircle className="w-6 h-6 mr-3 text-accent" />
          Requirements Summary
        </h2>
        <p className="text-textMuted mb-6">
          Based on your conversation, here's what we understand about your
          requirements:
        </p>

        {finalAnalysis?.requirements_understood ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(finalAnalysis.requirements_understood).map(
              ([key, value]) => (
                <Card
                  key={key}
                  className="p-4 bg-surface hover:bg-surfaceHover transition-colors"
                >
                  <h4 className="font-semibold text-text capitalize mb-2 flex items-center">
                    <div className="w-2 h-2 bg-accent rounded-full mr-2" />
                    {key.replace(/_/g, " ")}
                  </h4>
                  <p className="text-sm text-textSecondary leading-relaxed">
                    {value}
                  </p>
                </Card>
              )
            )}
          </div>
        ) : (
          <Card className="p-8 bg-surface text-center">
            <AlertCircle className="w-12 h-12 text-textMuted mx-auto mb-4" />
            <p className="text-textMuted">
              No requirements summary available. Please complete the chat
              conversation first.
            </p>
          </Card>
        )}
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 animate-slide-up">
          <h1 className="text-4xl font-bold mb-3 text-text flex items-center">
            <div className="w-10 h-10 bg-gradient-to-br from-accent to-secondary rounded-xl flex items-center justify-center mr-4">
              <Layers className="w-6 h-6 text-white" />
            </div>
            Architecture Generation
          </h1>
          <p className="text-textMuted text-lg">
            Generate and review your secure cloud architecture based on gathered
            requirements
          </p>
        </div>

        {/* Status Panel */}
        <div className="mb-8">{renderStatusPanel()}</div>

        {/* Main Content */}
        <div className="space-y-8">
          {/* Architecture Results */}
          {renderArchitectureResults()}

          {/* Requirements Summary */}
          {renderRequirementsSummary()}
        </div>
      </div>
    </div>
  );
};

export default ArchitecturePage;
