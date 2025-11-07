#!/usr/bin/env node

// Quick test to verify the Netlify function structure
const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying HealthQueue Netlify Structure...\n');

const requiredFiles = [
    'netlify.toml',
    'package.json',
    'netlify/functions/api.js',
    'public/index.html',
    'public/db.json'
];

let allFilesExist = true;

requiredFiles.forEach(file => {
    const filePath = path.join(__dirname, file);
    if (fs.existsSync(filePath)) {
        const stats = fs.statSync(filePath);
        console.log(`✅ ${file} (${stats.size} bytes)`);
    } else {
        console.log(`❌ ${file} - MISSING`);
        allFilesExist = false;
    }
});

console.log('\n📋 Checking package.json dependencies...');
try {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const requiredDeps = ['@netlify/blobs', 'serverless-http', 'express'];
    
    requiredDeps.forEach(dep => {
        if (pkg.dependencies && pkg.dependencies[dep]) {
            console.log(`✅ ${dep}: ${pkg.dependencies[dep]}`);
        } else {
            console.log(`❌ ${dep} - MISSING from dependencies`);
            allFilesExist = false;
        }
    });
} catch (error) {
    console.log('❌ Error reading package.json:', error.message);
    allFilesExist = false;
}

console.log('\n🔧 Checking netlify.toml configuration...');
try {
    const toml = fs.readFileSync('netlify.toml', 'utf8');
    if (toml.includes('[[redirects]]') && toml.includes('functions')) {
        console.log('✅ Netlify redirects configured');
        console.log('✅ Functions directory configured');
    } else {
        console.log('❌ Missing redirects or functions configuration');
        allFilesExist = false;
    }
} catch (error) {
    console.log('❌ Error reading netlify.toml:', error.message);
    allFilesExist = false;
}

console.log('\n🚀 Netlify Function Check...');
try {
    const apiContent = fs.readFileSync('netlify/functions/api.js', 'utf8');
    const requiredExports = ['@netlify/blobs', 'serverless-http', 'module.exports.handler'];
    
    requiredExports.forEach(export_ => {
        if (apiContent.includes(export_)) {
            console.log(`✅ ${export_} found in api.js`);
        } else {
            console.log(`❌ ${export_} - MISSING from api.js`);
            allFilesExist = false;
        }
    });
} catch (error) {
    console.log('❌ Error reading api.js:', error.message);
    allFilesExist = false;
}

console.log('\n' + '='.repeat(50));
if (allFilesExist) {
    console.log('🎉 SUCCESS! All required files and configurations are present.');
    console.log('\n📋 Next steps:');
    console.log('1. Run: npm install');
    console.log('2. Run: npm run dev (for local testing)');
    console.log('3. Deploy to Netlify (connect repository)');
} else {
    console.log('❌ FAILURE! Some required files or configurations are missing.');
    console.log('Please check the errors above and ensure all files are present.');
}
console.log('='.repeat(50));