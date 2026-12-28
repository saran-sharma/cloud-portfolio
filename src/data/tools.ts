import azure from "@/assets/tools/azure.svg";
import claude from "@/assets/tools/claude.svg";
import dataFactory from "@/assets/tools/data-factory.svg";
import databricks from "@/assets/tools/databricks.svg";
import docker from "@/assets/tools/docker.svg";
import githubActions from "@/assets/tools/github-actions.svg";
import kubernetes from "@/assets/tools/kubernetes.svg";
import openai from "@/assets/tools/openai.svg";
import powerBi from "@/assets/tools/power-bi.svg";
import powershell from "@/assets/tools/powershell.svg";
import python from "@/assets/tools/python.svg";
import spark from "@/assets/tools/spark.svg";
import terraform from "@/assets/tools/terraform.svg";

/** The diagram beside the title. Every step restates the metrics platform case study in portfolio.ts. */
export const platformSteps = [
  { name: "Azure Data Factory", logo: dataFactory, text: "Orchestrates the pipelines" },
  { name: "PySpark and Delta Lake on Azure Synapse", logo: spark, text: "Clean, check and model the data", layers: ["Bronze", "Silver", "Gold"] },
  { name: "Serverless SQL", logo: azure, text: "Serves seven governed metric domains" },
  { name: "Power BI", logo: powerBi, text: "One dashboard, one source of numbers" },
];

/** The line of logos: tools that are not in the diagram. `listed` is where the site already names each one. */
export const moreTools = [
  { name: "Databricks", logo: databricks, listed: "Azure Databricks" },
  { name: "Python", logo: python, listed: "Python" },
  { name: "Terraform", logo: terraform, listed: "Terraform" },
  { name: "Docker", logo: docker, listed: "Docker" },
  { name: "Kubernetes", logo: kubernetes, listed: "Kubernetes / AKS" },
  { name: "GitHub Actions", logo: githubActions, listed: "GitHub Actions" },
  { name: "PowerShell", logo: powershell, listed: "PowerShell" },
  { name: "OpenAI", logo: openai, listed: "OpenAI" },
  { name: "Claude", logo: claude, listed: "Claude Certified Associate - Foundations" },
];
