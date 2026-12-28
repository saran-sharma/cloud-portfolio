import azure from "@/assets/tools/azure.svg";
import claude from "@/assets/tools/claude.svg";
import dataFactory from "@/assets/tools/data-factory.svg";
import databricks from "@/assets/tools/databricks.svg";
import docker from "@/assets/tools/docker.svg";
import entraId from "@/assets/tools/entra-id.svg";
import githubActions from "@/assets/tools/github-actions.svg";
import kubernetes from "@/assets/tools/kubernetes.svg";
import openai from "@/assets/tools/openai.svg";
import powerBi from "@/assets/tools/power-bi.svg";
import powershell from "@/assets/tools/powershell.svg";
import python from "@/assets/tools/python.svg";
import spark from "@/assets/tools/spark.svg";
import terraform from "@/assets/tools/terraform.svg";

/**
 * The small books that circle the title of the home page. `listed` is where the site already names the tool: a skill, a
 * project tool or a certification. Phones show the first eight.
 */
export const heroTools = [
  { name: "Docker", logo: docker, listed: "Docker" },
  { name: "Synapse", logo: azure, listed: "Azure Synapse Analytics" },
  { name: "Claude", logo: claude, listed: "Claude Certified Associate - Foundations" },
  { name: "Kubernetes", logo: kubernetes, listed: "Kubernetes / AKS" },
  { name: "Python", logo: python, listed: "Python" },
  { name: "Databricks", logo: databricks, listed: "Azure Databricks" },
  { name: "Terraform", logo: terraform, listed: "Terraform" },
  { name: "Spark", logo: spark, listed: "Apache Spark" },
  { name: "Power BI", logo: powerBi, listed: "Power BI" },
  { name: "OpenAI", logo: openai, listed: "OpenAI" },
  { name: "Data Factory", logo: dataFactory, listed: "Azure Data Factory" },
  { name: "GitHub Actions", logo: githubActions, listed: "GitHub Actions" },
  { name: "PowerShell", logo: powershell, listed: "PowerShell" },
  { name: "Entra ID", logo: entraId, listed: "Microsoft Entra ID" },
];
