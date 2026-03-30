-- CreateTable
CREATE TABLE "Team" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Team_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImageCapture" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "imageData" TEXT NOT NULL,
    "countCycle" INTEGER NOT NULL,
    "processed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImageCapture_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImageAnalysis" (
    "id" TEXT NOT NULL,
    "captureId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "activity" TEXT NOT NULL,
    "currentContext" TEXT,
    "toolsVisible" TEXT[],
    "aiToolsPresent" TEXT[],
    "aiBuilding" BOOLEAN NOT NULL,
    "aiBuildingReason" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "productivityLevel" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "cycleNumber" INTEGER NOT NULL,

    CONSTRAINT "ImageAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProgressSummary" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "cycleNumber" INTEGER NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3) NOT NULL,
    "gptScore" DOUBLE PRECISION NOT NULL,
    "gptSummary" TEXT NOT NULL,
    "gptAiFlag" BOOLEAN NOT NULL,
    "gptAiLevel" TEXT NOT NULL,
    "llamaScore" DOUBLE PRECISION NOT NULL,
    "llamaSummary" TEXT NOT NULL,
    "llamaAiFlag" BOOLEAN NOT NULL,
    "llamaAiLevel" TEXT NOT NULL,
    "meanScore" DOUBLE PRECISION NOT NULL,
    "finalAiFlag" BOOLEAN NOT NULL,
    "finalAiLevel" TEXT NOT NULL,
    "combinedSummary" TEXT NOT NULL,
    "contributions" TEXT NOT NULL,
    "concerns" TEXT[],
    "recommendations" TEXT[],
    "productivityTrend" TEXT NOT NULL,
    "collaborationScore" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProgressSummary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ImageCapture_teamId_countCycle_idx" ON "ImageCapture"("teamId", "countCycle");

-- CreateIndex
CREATE INDEX "ImageCapture_userId_countCycle_idx" ON "ImageCapture"("userId", "countCycle");

-- CreateIndex
CREATE UNIQUE INDEX "ImageAnalysis_captureId_key" ON "ImageAnalysis"("captureId");

-- CreateIndex
CREATE INDEX "ImageAnalysis_teamId_cycleNumber_idx" ON "ImageAnalysis"("teamId", "cycleNumber");

-- CreateIndex
CREATE INDEX "ImageAnalysis_userId_cycleNumber_idx" ON "ImageAnalysis"("userId", "cycleNumber");

-- CreateIndex
CREATE INDEX "ProgressSummary_teamId_cycleNumber_idx" ON "ProgressSummary"("teamId", "cycleNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ProgressSummary_teamId_cycleNumber_key" ON "ProgressSummary"("teamId", "cycleNumber");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImageCapture" ADD CONSTRAINT "ImageCapture_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImageCapture" ADD CONSTRAINT "ImageCapture_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImageAnalysis" ADD CONSTRAINT "ImageAnalysis_captureId_fkey" FOREIGN KEY ("captureId") REFERENCES "ImageCapture"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImageAnalysis" ADD CONSTRAINT "ImageAnalysis_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImageAnalysis" ADD CONSTRAINT "ImageAnalysis_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgressSummary" ADD CONSTRAINT "ProgressSummary_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
